extends SceneTree

func _initialize():
	run.call_deferred()

func run():
	var data = JSON.parse_string(FileAccess.get_file_as_string("res://../../tmp/training.json"))
	var enemy = preload("res://enemy.gd").new()
	root.add_child(enemy)
	enemy.start({"hp":500,"damage":15,"id":"training"},Vector3(0,0,-1.6),"hound")
	await physics_frame
	for entry in data.fixtures:
		var hero = preload("res://player.gd").new()
		root.add_child(hero)
		hero.start(Vector3.ZERO,entry,func(_text,_type): pass)
		var a = hero.skills[0]
		var input = data.input.duplicate(true)
		hero.hp = 72
		hero.spirit = 100
		enemy.hp = 500
		enemy.soaked = 0
		enemy.wounds.clear()
		enemy.position = Vector3(0,0,-1.6)
		input.strike = true
		input.heldSkills = [true,false,false,false,false]
		hero.update(.016,input,[enemy],[hero])
		input.strike = false
		if a.id=="thornbinderSeedReliquary" and a.form=="base" and hero.effects.wisps.size()!=4:
			printerr("Seed pod count")
			quit(1)
			return
		var channel_test = a.form=="base" and a.id in ["waveriderMaelstrom","gravecallerMurmuringHost","oathkeeperLitanyOfIron"]
		var paid = hero.spirit
		for j in (10 if channel_test else 40):
			hero.position = Vector3.ZERO
			hero.update(.05,input,[enemy],[hero])
		if !hero.recovery.has(a.id):
			printerr("No cast ",a.id," ",a.form)
			quit(1)
			return
		if a.id=="thornbinderSeedReliquary" and a.form=="base":
			if !enemy.wounds.has(hero.uid+a.id) or enemy.hp>=500:
				printerr("Seed bite wound")
				quit(1)
				return
		if channel_test:
			if hero.channel!=0 or hero.spirit>=paid or (a.id=="waveriderMaelstrom" and (enemy.soaked<=0 or enemy.hp>=500)):
				printerr("Channel failed ",a.id,hero.channel,paid,hero.spirit,enemy.soaked,enemy.hp)
				quit(1)
				return
			input.heldSkills[0] = false
			hero.update(.016,input,[enemy],[hero])
			if hero.channel>=0:
				printerr("Release failed ",a.id)
				quit(1)
				return
			if a.id=="waveriderMaelstrom":
				hero.effects.water_cast(a)
				hero.effects.water_cast(a)
				var enhanced = hero.effects.water_cast(a)
				if !enhanced.get("empowered",false) or hero.effects.flow!=0 or enhanced.scale<=a.scale:
					printerr("Flow cycle")
					quit(1)
					return
		if a.id=="thornbinderCorpsebloom" and a.form=="base":
			if !hero.effects.fields.is_empty() or !hero.effects.seeds.has(enemy):
				printerr("Early Corpsebloom")
				quit(1)
				return
			enemy.hp = 0
			hero.effects.mark_death(hero,enemy,[enemy])
			hero.effects.mark_death(hero,enemy,[enemy])
			if hero.effects.fields.size()!=1:
				printerr("Corpsebloom failed to trigger once")
				quit(1)
				return
		if a.id=="fellhunterExecutionWindow" and a.form=="base":
			hero.cast_order.append("fellhunterBearTrap")
			hero.recovery.fellhunterBearTrap = 18.0
			hero.effects.mark_death(hero,enemy,[enemy])
			if hero.recovery.fellhunterBearTrap!=18:
				printerr("Refund without a weapon kill")
				quit(1)
				return
			for i in 4:
				enemy.hp = 1
				hero.attack([enemy],0)
			if hero.recovery.fellhunterBearTrap!=9:
				printerr("Execution refund cap")
				quit(1)
				return
		if a.charges==2 and a.cd>2.1 and hero.queues.has(a.id):
			if !check_charge(hero,a):
				printerr("Charge queue ",a.id)
				quit(1)
				return
		if a.id=="oathkeeperHallowedBlades" and hero.halo.get_child_count()!=(3 if a.form=="base" else 4):
			printerr("Blade count ",a.form)
			quit(1)
			return
		if a.form=="petalknight":
			if (a.index==0 and (enemy.hp>=460 or !enemy.evidence.has(hero.uid))) or (a.index==2 and hero.allies.size()!=3) or (a.index==3 and (hero.effects.wild!=3 or hero.model.mace.visible)) or (a.index==4 and (hero.hp<=72 or hero.hp>78.1 or enemy.hp>=500)):
				printerr("Petal Knight ",a.id," ",hero.hp," ",enemy.hp)
				quit(1)
				return
		await process_frame
		# The test advances simulation faster than real time. Let sword flight
		# tweens return to their sockets before tearing down this actor.
		if a.id=="oathkeeperHallowedBlades": await create_timer(1).timeout
		hero.reset_effects()
		hero.dismiss()
		hero.queue_free()
		await process_frame
	print("PASS ",data.fixtures.size()," casts, Flow, channel release, seed wounds and Petal Knight checks")
	quit()


func check_charge(hero,a):
	if hero.recovering(a)>0: return false
	hero.spend(a)
	var next = hero.recovering(a)
	if next<=0: return false
	hero.tick_charges(next+.01)
	return hero.recovering(a)==0 and hero.queues[a.id].size()==1

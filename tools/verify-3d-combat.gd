extends SceneTree

func _initialize():
	run.call_deferred()

func check(ok,label):
	if !ok:
		printerr("Failed ",label)
		quit(1)
		return false
	return true

func run():
	var data = JSON.parse_string(FileAccess.get_file_as_string("res://../../tmp/duel.json"))
	var team = []
	for i in 4:
		var hero = preload("res://player.gd").new()
		root.add_child(hero)
		hero.start(Vector3(i,0,0),data[i],func(_text,_type): pass)
		team.append(hero)
	var fae = team[0]
	var tank = team[1]
	var party = preload("res://party.gd").new()
	root.add_child(party)
	var enemies = []
	for i in 2:
		var enemy = preload("res://enemy.gd").new()
		root.add_child(enemy)
		enemy.start({"hp":100+i*100,"damage":15,"id":str(i)},Vector3(i,0,-1.6),"hound")
		enemies.append(enemy)
	await physics_frame
	var foe = enemies[0]
	var input = data[4]
	input.lock = true
	input.leap = true
	fae.update(.016,input,enemies,team)
	if !check(fae.locked==foe and fae.allies.size()==3,"lock and summon"): return
	input.lock = false
	input.leap = false
	input.cycle = true
	fae.aim(input,enemies,.016)
	if !check(fae.locked==enemies[1] and tank.locked==null,"independent switch"): return
	var golem = fae.allies[0]
	var fairy = fae.allies[1]
	var hunter = fae.allies[2]
	golem.position.x = -1
	golem.update(.016,enemies,team)
	if !check(party.nearest(foe,team+[golem])==golem and enemies[1].taunt==0,"taunt and boss resistance"): return
	hunter.wait = 0
	hunter.update(.016,enemies,team)
	if !check(foe.hp<100,"hunter attack"): return
	foe.engaged = true
	foe.credit = {tank.uid:true}
	tank.hp = 50
	fairy.wait = 0
	fairy.update(.016,enemies,team)
	if !check(tank.hp>50 and foe.credit.has(fae.uid),"effective heal credit"): return
	fairy.wait = 0
	fairy.update(.016,enemies,team)
	if !check(tank.ward>0 and tank.protect(20,foe)<20,"ward"): return
	golem.receive(foe)
	golem.update(.016,enemies,team)
	if !check(golem.bar.visible,"injured summon bar"): return
	foe.credit.clear()
	fae.mend(tank,0,enemies)
	if !check(foe.credit.is_empty(),"zero healing"): return
	input.cycle = false
	fae.dismiss()
	fae.spirit = 40
	fae.cooldown = 0
	input.strike = true
	input.channel = true
	fae.update(.016,input,enemies,team)
	input.strike = false
	var remaining = fae.spirit
	fae.update(.1,input,enemies,team)
	if !check(fae.channel==0 and remaining-fae.spirit>1,"channel drain"): return
	input.channel = false
	fae.update(.016,input,enemies,team)
	if !check(fae.channel==-1,"release"): return
	fae.cooldown = 0
	input.fifth = true
	fae.update(.016,input,enemies,team)
	if !check(fae.wings==17,"wings duration"): return
	input.fifth = false
	input.third = true
	fae.update(.016,input,enemies,team)
	var wounded = tank.hp
	input.third = false
	fae.update(.016,input,enemies,team)
	if !check(fae.storm>6 and tank.hp>wounded,"Thornstorm heals party"): return
	input.attack = true
	var life = foe.hp
	tank.update(.016,input,enemies,team)
	if !check(foe.hp==life and tank.contact>0,"mace windup"): return
	input.attack = false
	tank.update(.21,input,enemies,team)
	if !check(foe.hp<life,"mace contact"): return
	var caster = team[2]
	var beam = team[3]
	input.heldSkills = [false,false,false,false,false]
	var commands = ["strike","leap","third","fourth","fifth"]
	for i in caster.skills.size():
		if caster.skills[i] and caster.skills[i].id=="hydromancerBubbleWard":
			input[commands[i]] = true
			input.heldSkills[i] = true
			caster.update(.1,input,enemies,team)
			if !check(caster.charging==i and tank.bubble==0,"charge commitment"): return
			input[commands[i]] = false
			input.heldSkills[i] = false
			caster.update(.1,input,enemies,team)
	if !check(tank.bubble>0 and fae.bubble>0,"release party bubble"): return
	for i in beam.skills.size():
		if beam.skills[i] and beam.skills[i].index==0:
			input[commands[i]] = true
			input.heldSkills[i] = true
			beam.update(.016,input,enemies,team)
			if !check(beam.channel==i,"Dawncarver channel"): return
			input[commands[i]] = false
			input.heldSkills[i] = false
	tank.cooldown = 0
	tank.spirit = 40
	tank.position = Vector3.ZERO
	input.leap = true
	tank.update(.016,input,enemies,team)
	if !check(tank.blades>0 and tank.halo.get_child_count()==3,"Hallowed Blades"): return
	input.leap = false
	var total = foe.hp+enemies[1].hp
	tank.update(.016,input,enemies,team)
	await create_timer(.55).timeout
	if !check(foe.hp+enemies[1].hp<total,"blade contact"): return
	print("PASS charge, ward, beam and swords")
	tank.bubble = 0
	tank.ward = 0
	tank.blades = 0
	tank.hp = 100
	tank.position = Vector3.ZERO
	tank.face(Vector3.FORWARD)
	tank.guard = true
	foe.position = Vector3.FORWARD*1.55
	foe.face(-Vector3.FORWARD)
	var reserve = tank.stamina
	tank.receive(foe)
	if !check(tank.conviction==1 and tank.stamina<reserve,"guard reward"): return
	tank.guard = false
	tank.dodge = .2
	var protected_hp = tank.hp
	tank.receive(foe)
	if !check(tank.hp==protected_hp,"dodge"): return
	tank.dodge = 0
	var delay = {"sword":.11,"mace":.2,"staff":.21,"bow":.27,"scythe":.25}
	for sheet in data[5]:
		tank.configure(sheet)
		tank.position = Vector3.ZERO
		tank.cooldown = 0
		tank.buffer = 0
		foe.hp = 100
		foe.position = Vector3.FORWARD*(tank.stats.reach-.1)
		input.attack = true
		tank.update(.016,input,[foe],team)
		if !check(is_equal_approx(tank.contact,delay[tank.stats.style]) and foe.hp==100,"delayed hit "+tank.stats.style): return
		input.attack = false
		tank.update(tank.contact+.01,input,[foe],team)
		if !check(foe.hp<100,"weapon hit "+tank.stats.style): return
		foe.position = tank.position+Vector3.FORWARD*(tank.stats.reach+.25)
		life = foe.hp
		tank.attack([foe],0)
		if !check(foe.hp==life,"spacing "+tank.stats.style): return
	print("PASS guard, dodge, five weapon windups, contacts and reach")
	for child in root.get_children(): child.queue_free()
	await process_frame
	await process_frame
	print("PASS channel, wings, storm, mace contact")
	print("PASS lock, switch, trio, taunt, hunter, healing, protection, bar and support credit")
	quit()

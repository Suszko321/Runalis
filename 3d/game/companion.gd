extends "res://actor.gd"

var master
var spec
var kind
var split = false
var wait = .4
var count = 0
var maximum
var formation
var taunt_cd = 0.0
var heal_cd = 0.0
var ward_cd = 0.0
var bar = Label3D.new()

func start(hero,form,slot,small):
	master = hero
	spec = form
	kind = form.kind
	split = small
	formation = slot
	maximum = round(spec.health*54*(.44 if small else 1.0))
	hp = maximum
	add_child(bar)
	bar.position.y = 2.45 if kind=="golem" else 1.88
	bar.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	bar.modulate = Color("7dd29c")
	bar.pixel_size = .005
	bar.visible = false
	var grove = kind in ["thornling","elder","hunter"]
	var role = "hound" if grove else ("guard" if spec.reach<4 else "priest")
	spawn(hero.position,kind if kind in ["fairy","golem"] else role,spec.hue)
	model.scale = Vector3.ONE*(.64 if small else clampf(.69+spec.health*.14,.76,1.32))
	var c = "!"+spec.hue
	model.part(model.torso,"gem",Vector3(0,.86,-.28),Vector3(.27,.09,.07),c)
	if spec.get("rose",false):
		for i in 7:
			var angle = i*TAU/7
			model.part(model.torso,"gem",Vector3(.35,.42,0).rotated(Vector3.UP,angle),Vector3(.35,.67,.23),"!e72c59",Vector3(0,angle,-.6))
	if kind=="fairy":
		model.scale = Vector3.ONE*.56
		for i in [-1,1]:
			for j in 2: model.part(model.torso,"gem",Vector3(.49*i,.57-j*.49,.26),Vector3(.514,.923,.127),"!e596ff",Vector3(0,0,i*(-.74-j*1.62)))
	elif kind=="golem":
		var mask = model.rig.socket("Head")
		model.part(mask,"gem",Vector3(0,.17,-.08),Vector3(.62,.76,.53),"693e2c")
		for hand in model.arms:
			model.part(hand,"gem",Vector3(0,.068,0),Vector3(.43,.51,.48),"71462c")
		for i in [-1,1]:
			model.part(mask,"gem",Vector3(i*.098,.19,-.32),Vector3(.101,.062,.042),"!ffd978")
			model.part(mask,"gem",Vector3(i*.197,.438,0),Vector3(.364,.246,.276),"498046")
			model.part(model.torso,"gem",Vector3(i*.396,.294,0),Vector3(.49,.689,.47),"58382b")
			model.beam(model.torso,Vector3(.13*i,.8,0),Vector3(i*.49,1.4,0),.139,"7e5431","cone")
		model.part(model.torso,"gem",Vector3(0,.426,-.286),Vector3(.31,.31,.22),"!f483b5")
	elif kind=="hunter":
		model.scale = Vector3.ONE*.84
		for i in [-1,1]:
			var fork = Vector3(i*.46,1.07,-.66)
			model.beam(model.torso,Vector3(i*.133,.45,-.9),fork,.118,"deac76")
			for j in 3:
				model.beam(model.torso,fork,Vector3(i*(.25+j*.24),1.5-j*.085,-1+j*.27),.107,"!ffd79d","cone")
			model.part(model.torso,"gem",Vector3(i*.195,.36,-1.239),Vector3(.199,.147,.135),"!bc88ff")
			model.beam(model.torso,Vector3(0,.15,.76),Vector3(.25*i,.64,1.56),.34,"!ba78ef","cone")
	elif grove:
		model.scale = Vector3.ONE*(1.31 if kind=="elder" else .56)
		for j in 3:
			var p = Vector3(0,.61,-.85+j*.57)
			for i in 6:
				var v = Vector3(sin(i*PI/3),.18,cos(i*PI/3))
				model.part(model.torso,"gem",p+v*.17,Vector3(.28,.24,.28),"ac2456" if i%2 else "de697b")
			model.part(model.torso,"gem",p+Vector3.UP*.13,Vector3(.21,.18,.21),"!ffbe59")
		for side in [-1,1]:
			model.beam(model.torso,Vector3(.17*side,.51,-.67),Vector3(side*.64,1.18,-.25),.19,"6f9354","cone")
	elif kind=="reefGolem":
		for side in [-1,1]:
			model.part(model.torso,"gem",Vector3(side*.42,.5,0),Vector3(.64,.72,.74),"38696c")
			model.part(model.torso,"cone",Vector3(side*.42,.95,0),Vector3(.28,.65,.32),c)
	elif kind=="bound":
		for i in 4: model.part(model.torso,"box",Vector3(0,.18+i*.1,-.29),Vector3(.48,.05,.15),"c5b492")
	else: model.part(model.torso,"ring",Vector3.UP*1.48,Vector3(.95,.4,.95),c)

func receive(enemy):
	if enemy.position.distance_to(position)>enemy.reach+.5 or !clear_line(enemy.position): return
	enemy.credit[master.uid] = true
	if spec.get("rose",false): master.effects.hit(master,enemy,spec.source,minf(5,enemy.data.damage*.22))
	hp = maxf(0,hp-protect(maxf(3,enemy.data.damage-spec.armour*.22),enemy))
	pulse("!fe6a62",.72)

func update(dt,enemies,party):
	bar.visible = hp<maximum and party.size()>1
	if bar.visible:
		var filled = ceili(8*hp/maximum)
		bar.text = "▰".repeat(filled)+"▱".repeat(8-filled)
	taunt_cd -= dt
	heal_cd -= dt
	ward_cd -= dt
	wait = maxf(0,wait-dt)
	var follow = master.position+Vector3(1.38 if formation%2 else -1.38,0,.8+formation*.54).rotated(Vector3.UP,master.yaw)
	if position.distance_to(master.position)>13 or position.y< -6: position = master.position
	var target
	var best = 10.5
	for enemy in enemies:
		if enemy.hp<=0 or enemy.position.distance_to(master.position)>11: continue
		var dist = enemy.position.distance_to(position)
		if dist<best and clear_line(enemy.position):
			best = dist
			target = enemy
	if kind=="golem" and taunt_cd<=0 and target and best<4.4:
		for foe in enemies:
			if foe.original_health<140 and foe.position.distance_to(position)<4 and clear_line(foe.position):
				foe.taunter = self
				foe.taunt = 2.45
				taunt_cd = 5.1
		if taunt_cd>0: pulse("!c69450",3.2)
	var covered = kind=="hunter" and target and target.taunt>0 and is_instance_valid(target.taunter) and target.taunter.master==master and position.distance_to(target.taunter.position)<7
	if kind=="fairy" and wait<=0:
		var patients = party.duplicate()
		for hero in party: patients.append_array(hero.allies)
		var urgent
		var worst = .119
		for patient in patients:
			if patient.hp<=0 or patient.position.distance_to(position)>6 or !clear_line(patient.position): continue
			var ratio = patient.hp/(float(patient.stats.maxHp) if "stats" in patient else float(patient.maximum))
			if 1-ratio>worst:
				urgent = patient
				worst = 1-ratio
		if urgent:
			if ward_cd<=0 and urgent.ward<=0 and (worst>.24 or urgent.last_hit<2) and (worst<.38 or heal_cd>0):
				urgent.ward = 3.2
				urgent.ward_owner = master
				urgent.pulse("!a594ff",1.3)
				ward_cd = 6
				wait = .38
			elif heal_cd<=0:
				var life = urgent.stats.maxHp if "stats" in urgent else urgent.maximum
				mend(urgent,minf(18,life*.085),enemies)
				heal_cd = 2.55
				wait = .38
	if kind=="seaNymph" and wait<=0:
		var injured
		for ally in party:
			if ally.hp>0 and ally.hp<91 and ally.position.distance_to(position)<9 and (!injured or ally.hp<injured.hp):
				injured = ally
		if injured:
			mend(injured,12,enemies)
			injured.safety = .7
			injured.pulse("!75efff",1.4)
			wait = spec.rate
	var move = Vector3.ZERO
	if target:
		face(target.position-position)
		if best>(1.9 if covered else spec.reach): move = facing*5.4
		elif wait<=0:
			wait = spec.rate
			swing = .33
			count += 1
			var damage = minf(target.hp,round(13*spec.damage*(1.18 if covered else 1.0)*(.58 if split else 1)))
			target.credit[master.uid] = true
			target.contribute(master.uid,spec.get("source",""),damage)
			target.hp -= damage
			if spec.get("rose",false): master.effects.roseguard = 3
			if kind=="thornling": target.slow = 1.4
			if kind=="elder" and count%3==0:
				target.hp -= 12
				hp = minf(maximum,hp+8)
				pulse("!ce496b",1.7)
			target.flash()
			if spec.reach>4 and !covered: master.link(target,position-master.position)
			if kind in ["lich","bound"]:
				var heal = minf(master.drain_budget,damage*(.08 if spec.specter else .04))
				master.hp = minf(master.stats.maxHp,master.hp+heal)
				master.drain_budget -= heal
				if spec.specter:
					for hero in party:
						if hero!=master and hero.hp>0 and position.distance_to(hero.position)<6:
							hero.hp = minf(hero.stats.maxHp,hero.hp+heal)
			if count%3==0 and kind=="lich":
				target.pulse("!ad9eff",2.7)
				for other in enemies:
					if target!=other and other.position.distance_to(target.position)<2.7: other.credit[master.uid] = true; other.hp -= damage*.55
	elif position.distance_to(follow)>.55:
		face(follow-position)
		move = facing*minf(7.7,position.distance_to(follow)*3.8)
	else: face(master.facing)
	walk(move,dt)
	model.animate(dt,move.length(),sin(swing*PI/.33))

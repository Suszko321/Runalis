extends "res://actor.gd"

var data
var reach
var windup = 0.0
var delay = 0.0
var danger
var engaged = false
var duration
var preferred_side = 1
var rooted = false
var enraged = false

func start(definition,point,role):
	data = definition
	spawn(point,role,"ab2933")
	hp = data.hp
	reach = 2.36 if model.heavy else 1.87
	duration = .98 if model.heavy else .68
	rooted = role=="heart"
	if rooted:
		reach = 4.35
		duration = 1.25
		model.torso.visible = false
		model.part(model,"gem",Vector3.UP*1.2,Vector3(1.3,2.3,1.3),"!e73859")
		for i in 9:
			var v = Vector3(sin(i*.698),0,cos(i*.698))
			model.beam(model,v*1.2,v*.41+Vector3.UP*1.78,.48,"692438","taper")
	if data.hp>=140:
		for i in 7:
			var v = Vector3(sin(i*.898),0,cos(i*.898))
			model.part(model.torso,"cone",v*.36+Vector3.UP*.99,Vector3(.18,.65,.18),"e39d44")
	danger = model.part(model,"ring",Vector3.UP*.14,Vector3.ONE*.2,"!ff4423")
	danger.visible = false
	face(Vector3.FORWARD)

func recover(seconds):
	delay = seconds
	windup = 0
	danger.visible = false

func update(dt,player,others):
	if !enraged and data.hp>=140 and hp<data.hp*.5:
		enraged = true
		pulse("!ff5629",3.2)
		duration *= .8
		data.attackRate *= .74
		reach += .55
	var diff = player.position-position
	var dist = diff.length()
	if dist<9.4 and player.position.z>31 and clear_line(player.position): engaged = true
	if dist>16 or position.distance_to(home)>14 or player.position.z<30: engaged = false
	var move = Vector3.ZERO
	if windup>0:
		windup -= dt
		danger.scale = Vector3.ONE*lerpf(.62,reach*1.48,1-windup/duration)
		if windup<=0:
			swing = .33
			player.receive(self)
			recover(data.attackRate*.71)
	elif delay>0: delay -= dt
	elif engaged:
		face(diff)
		if dist<reach and clear_line(player.position):
			windup = duration
			danger.visible = true
		else:
			move = facing * (2.75 if model.heavy else 3.55)
			if !clear_line(player.position):
				move = facing.rotated(Vector3.UP,preferred_side*1.04)*3.2
			for other in others:
				var separation = position-other.position
				if other!=self and separation.length()<1.6: move += separation.normalized()*1.75
	elif position.distance_to(home)>.56:
		face(home-position)
		move = facing*3
		if !clear_line(home): move = facing.rotated(Vector3.UP,preferred_side*1.04)*3
	if rooted: move = Vector3.ZERO
	walk(move,dt)
	if is_on_wall() and move.length()>1:
		move = get_wall_normal().cross(Vector3.UP)*preferred_side*3.5
		walk(move,dt)
	model.animate(dt,move.length(),sin(swing*PI/.33),false,0,0,1-windup/duration if windup>0 else 0.0)


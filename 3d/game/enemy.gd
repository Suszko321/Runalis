extends "res://actor.gd"

var taunter
var taunt = 0.0
var locked_victim
var data
var marks = 0
var credit = {}
var evidence = {}

func contribute(uid,id,amount):
	if amount<=0 or !id: return
	credit[uid] = true
	if !evidence.has(uid): evidence[uid] = {}
	evidence[uid][id] = evidence[uid].get(id,0)+minf(amount,maxf(0,hp))
var wounds = {}
var exposed = 0.0
var soaked = 0.0
var weakened = 0.0
var frost = 0
var combo = {}
func wound(uid,id,damage):
	var key = uid+id
	wounds[key] = {"uid":uid,"id":id,"damage":damage,"time":2.6,"tick":wounds.get(key,{}).get("tick",.5)}

var bound = 0.0
var reach
var windup = 0.0
var delay = 0.0
var danger
var engaged = false
var duration
var preferred_side = 1
var rooted = false
var enraged = false
var slow = 0.0
var original_health
var patrol_time = 0.0

func scale_party(n):
	if original_health<140: return
	var maximum = round(original_health*[1.0,1.35,1.7,2.1][n-1])
	hp = hp*maximum/data.hp
	data.hp = maximum

func start(definition,point,role):
	data = definition.duplicate()
	original_health = data.hp
	spawn(point,role,"586559" if data.get("wild",false) else "ab2933")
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
	exposed = maxf(0,exposed-dt)
	soaked = maxf(0,soaked-dt)
	weakened = maxf(0,weakened-dt)
	for key in wounds.keys():
		var w = wounds[key]
		w.time -= dt
		w.tick -= dt
		if w.tick<=0:
			w.tick += .5
			contribute(w.uid,w.id,w.damage)
			hp -= w.damage
			if hp<=0: return
		if w.time<=0: wounds.erase(key)
	if !enraged and data.hp>=140 and hp<data.hp*.5:
		enraged = true
		pulse("!ff5629",3.2)
		duration *= .8
		data.attackRate *= .74
		reach += .55
	taunt = maxf(0,taunt-dt)
	var diff = player.position-position
	var dist = diff.length()
	if dist<9.4 and (player.position.z>31 or !data.id.begins_with("oldWell")) and clear_line(player.position): engaged = true
	if dist>16 or position.distance_to(home)>14 or (player.position.z<30 and data.id.begins_with("oldWell")): engaged = false
	var move = Vector3.ZERO
	if windup>0:
		windup -= dt
		danger.scale = Vector3.ONE*lerpf(.62,reach*1.48,1-windup/duration)
		if windup<=0:
			swing = .33
			if is_instance_valid(locked_victim) and locked_victim.hp>0: locked_victim.receive(self)
			recover(data.attackRate*.71)
	elif delay>0: delay -= dt
	elif engaged:
		face(diff)
		if dist<reach and clear_line(player.position):
			locked_victim = player
			windup = duration
			danger.visible = true
		else:
			move = facing * (2.75 if model.heavy else 3.55)
			if !clear_line(player.position):
				move = facing.rotated(Vector3.UP,preferred_side*1.04)*3.2
			for other in others:
				var separation = position-other.position
				if other!=self and separation.length()<1.6: move += separation.normalized()*1.75
	elif data.get("wild",false):
		patrol_time += dt*.44
		var dest = home+Vector3(cos(patrol_time)*2,0,sin(patrol_time)*1.7)
		face(dest-position)
		move = facing*minf(2.2,Vector2(dest.x-position.x,dest.z-position.z).length()*1.6)
	elif position.distance_to(home)>.56:
		face(home-position)
		move = facing*3
		if !clear_line(home): move = facing.rotated(Vector3.UP,preferred_side*1.04)*3
	if rooted or bound>0: move = Vector3.ZERO
	bound = maxf(0,bound-dt)
	if slow>0:
		slow -= dt
		move *= .68
	walk(move,dt)
	if is_on_wall() and move.length()>1:
		move = get_wall_normal().cross(Vector3.UP)*preferred_side*3.5
		walk(move,dt)
	model.animate(dt,move.length(),sin(swing*PI/.33),false,0,0,1-windup/duration if windup>0 else 0.0)

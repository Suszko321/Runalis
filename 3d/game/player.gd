extends "res://actor.gd"

var pitch = -.24
var yaw = 0.0
var camera = Camera3D.new()
var pivot = Node3D.new()
var arm = SpringArm3D.new()
var stamina = 100.0
var spirit = 40.0
var dodge = 0.0
var leap = 0.0
var cooldown = 0.0
var strike_cd = 0.0
var leap_cd = 0.0
var guard = false
var dash_dir
var stats
var skills
var feedback
var regen_wait = 0.0

func start(point, data, report):
	spawn(point,"hero","194f80")
	skills = data.skills
	feedback = report
	add_child(pivot)
	pivot.add_child(arm)
	arm.add_child(camera)
	arm.collision_mask = 1
	arm.spring_length = 4.75
	arm.shape = SphereShape3D.new()
	arm.shape.radius = .25
	arm.margin = .14
	camera.fov = 61
	camera.near = .07
	camera.far = 182

func look_at_goal(target):
	var v = position-target
	yaw = atan2(v.x,v.z)
	face(-v)

func camera_step(dt,inputs):
	yaw -= inputs.lookX + dt*inputs.turn*2.55
	pitch = clampf(pitch-inputs.lookY-dt*inputs.tilt*1.65,-.94,.26)
	pivot.rotation = Vector3(pitch,yaw,0)
	pivot.position = Vector3.UP*1.65 + Basis(Vector3.UP,yaw).x*.84
	model.visible = arm.get_hit_length()>.96

func update(dt,inputs,enemies):
	camera_step(dt,inputs)
	var axes = Basis(Vector3.UP,yaw)
	var forward = -axes.z
	var movement = (forward*inputs.forward+axes.x*inputs.right).limit_length()
	regen_wait = maxf(0,regen_wait-dt)
	cooldown = maxf(0,cooldown-dt)
	strike_cd = maxf(0,strike_cd-dt)
	leap_cd = maxf(0,leap_cd-dt)
	spirit = minf(40,spirit+dt*1.55)
	guard = inputs.guard and stamina>1 and cooldown<.19 and dodge<=0 and leap<=0
	if guard:
		stamina = maxf(0,stamina-7*dt)
		regen_wait = .55
	elif regen_wait <= 0: stamina = minf(stats.stamina,stamina+dt*21)
	if dodge<=0 and leap<=0:
		if guard: face(forward)
		elif movement.length()>.05 and swing<=0: face(movement)
		if inputs.dodge and stamina>=26:
			stamina -= 26
			regen_wait = .62
			dodge = .34
			dash_dir = movement.normalized() if movement.length()>.1 else forward
			guard = false
			feedback.call("Dodge","evade")
		elif cooldown<=0 and !guard:
			if inputs.leap and spirit>=skills[1].cost and leap_cd<=0:
				dash_dir = forward
				face(forward)
				leap_cd = skills[1].cd
				leap = .51
				spirit -= skills[1].cost
				feedback.call("Divine Leap","holy")
			elif inputs.strike and spirit>=skills[0].cost and strike_cd<=0:
				face(forward)
				strike_cd = skills[0].cd
				spirit -= skills[0].cost
				attack(enemies,1)
			elif inputs.attack:
				face(forward)
				attack(enemies,0)
	var speed = movement*(2.5 if guard or swing>.12 else 6.3)
	if dodge>0:
		speed = dash_dir*10
		dodge = maxf(0,dodge-dt)
	elif leap>0:
		speed = dash_dir*10.6
		leap = maxf(0,leap-dt)
		if leap<=0: attack(enemies,2)
	walk(speed,dt)
	model.animate(dt,speed.length(),sin(swing*PI/.33),guard,dodge/.34,leap/.51)
	model.mace.scale = Vector3.ONE*(1.28 if stats.steel else 1)
	model.shield.scale = Vector3.ONE*(1.24 if stats.iron else 1)

func attack(enemies,kind):
	cooldown = .43 if kind==0 else .55
	swing = .33
	var range_m = [2.82,3.18,3.85][kind]
	var damage = stats.damage
	if kind>0:
		damage += skills[kind-1].damage
		pulse("!ffda62",range_m)
	var hits = 0
	for enemy in enemies:
		var offset = enemy.position-position
		if enemy.hp<=0 or offset.length()>range_m or not clear_line(enemy.position): continue
		if kind!=2 and facing.dot(offset.normalized())<.12 and offset.length()>.8: continue
		if kind==2: enemy.recover(.98)
		enemy.hp -= damage
		enemy.flash()
		hits += 1
	if hits and kind==0: spirit = minf(40,spirit+5)
	feedback.call(("−%d" % damage) if hits else "Miss", "hit" if hits else "miss")

func receive(enemy):
	var to_enemy = enemy.position-position
	if dodge>0 or leap>0 or to_enemy.length()>enemy.reach+.54 or not clear_line(enemy.position) or enemy.facing.dot(-to_enemy.normalized())<.26:
		feedback.call("Evaded","evade")
		return
	var amount = enemy.data.damage
	if guard and facing.dot(to_enemy.normalized())>0 and stamina>=10:
		stamina -= 10
		amount = 1 if stats.iron else ceil(amount*.38)
		pulse("!8eeaff",1.13)
		feedback.call("Block  −%d" % amount,"block")
	else:
		flash()
		feedback.call("−%d HP" % amount,"hurt")
	hp = maxf(0,hp-amount)


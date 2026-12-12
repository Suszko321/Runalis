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
var vocation
var tint
var minion
var bound_time = 0.0
var bound_cast = 0.0
const COLOURS = {"oathkeeper":"194f80","gravecaller":"7d529d","fellhunter":"a94341",
	"waverider":"2296bb","thornbinder":"4a8447","lightbringer":"cc8f28"}

func start(point, data, report):
	vocation = data.classId
	tint = data.get("hue",COLOURS[vocation])
	spawn(point,"hero",tint)
	if vocation!="oathkeeper":
		model.shield.visible = false
		model.mace.visible = false
		for hand in model.arms:
			model.part(hand,"gem",Vector3(0,-.7,-.16),Vector3(.24,.37,.24),"!"+tint)
		if vocation=="gravecaller":
			minion = Figure.new()
			add_child(minion)
			minion.build("priest","73558e")
			minion.scale = Vector3.ONE*.79
			minion.visible = false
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
	if inputs.has("ration"):
		hp = minf(100,hp+inputs.ration.heal)
		stamina = minf(stats.stamina,stamina+inputs.ration.stamina)
	var axes = Basis(Vector3.UP,yaw)
	var forward = -axes.z
	var movement = (forward*inputs.forward+axes.x*inputs.right).limit_length()
	regen_wait = maxf(0,regen_wait-dt)
	cooldown = maxf(0,cooldown-dt)
	strike_cd = maxf(0,strike_cd-dt)
	leap_cd = maxf(0,leap_cd-dt)
	spirit = minf(stats.maxSpirit,spirit+dt*1.55)
	if bound_time>0: bound_dead(dt,enemies)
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
				spirit -= skills[1].cost
				feedback.call(skills[1].name,"holy")
				if vocation=="gravecaller":
					attack(enemies,2)
				else:
					leap = .51 if vocation=="oathkeeper" else .36
					if vocation=="fellhunter":
						for enemy in enemies:
							var offset = enemy.position-position
							if offset.length()<12 and facing.dot(offset.normalized())>.72 and clear_line(enemy.position):
								dash_dir = offset.normalized()
								link(enemy)
								break
			elif inputs.strike and spirit>=skills[0].cost and strike_cd<=0:
				face(forward)
				strike_cd = skills[0].cd
				spirit -= skills[0].cost
				if vocation=="gravecaller":
					bound_time = 10
					minion.visible = true
					feedback.call(skills[0].name,"holy")
				else: attack(enemies,1)
			elif inputs.attack:
				face(forward)
				attack(enemies,0)
	var speed = movement*(2.5 if guard or swing>.12 else 6.3*stats.speed)
	if dodge>0:
		speed = dash_dir*10
		dodge = maxf(0,dodge-dt)
	elif leap>0:
		speed = dash_dir*(10.6 if vocation=="oathkeeper" else 17.5)
		leap = maxf(0,leap-dt)
		if leap<=0: attack(enemies,2)
	walk(speed,dt)
	model.animate(dt,speed.length(),sin(swing*PI/.33),guard,dodge/.34,leap/.51 if vocation=="oathkeeper" else 0.0)
	model.mace.scale = Vector3.ONE*(1.28 if stats.steel else 1)
	model.shield.scale = Vector3.ONE*(1.24 if stats.iron else 1)

func link(enemy,origin=Vector3.ZERO):
	var ray = model.beam(self,origin+Vector3.UP,enemy.position-position+Vector3.UP,.115,"!"+tint)
	var t = create_tween()
	t.tween_property(ray,"scale:x",.001,.16)
	t.tween_callback(ray.queue_free)

func bound_dead(dt,enemies):
	bound_time -= dt
	bound_cast -= dt
	minion.visible = bound_time>0
	minion.position = Vector3(-1.15,.32+sin(bound_time*3)*.12,.35).rotated(Vector3.UP,yaw)
	minion.rotation.y = yaw
	minion.animate(dt,0)
	if bound_cast>0: return
	for enemy in enemies:
		if enemy.hp<=0 or position.distance_to(enemy.position)>9 or !clear_line(enemy.position): continue
		link(enemy,minion.position)
		enemy.hp -= 12
		enemy.flash()
		bound_cast = 1.3
		break

func attack(enemies,kind):
	cooldown = .43 if kind==0 else .55
	swing = .33
	var range_m = [2.82,3.18,3.85][kind]
	var ranged = (kind==1 and vocation in ["thornbinder","fellhunter","waverider"]) or (kind==2 and vocation=="gravecaller")
	if ranged: range_m = 10.5 if vocation in ["fellhunter","gravecaller"] else 7.8
	var damage = stats.damage
	if kind>0:
		damage += skills[kind-1].damage
		if !ranged: pulse("!ffda62" if vocation=="oathkeeper" else "!"+tint,range_m)
	var hits = 0
	for enemy in enemies:
		var offset = enemy.position-position
		if enemy.hp<=0 or offset.length()>range_m or not clear_line(enemy.position): continue
		if kind!=2 and facing.dot(offset.normalized())<.12 and offset.length()>.8: continue
		if ranged:
			if facing.dot(offset.normalized())<.77: continue
			link(enemy)
			if vocation=="thornbinder": enemy.recover(.74)
		elif kind==2: enemy.recover(.98)
		enemy.hp -= damage
		enemy.flash()
		hits += 1
	if hits and kind==0: spirit = minf(stats.maxSpirit,spirit+5)
	feedback.call(("−%d" % damage) if hits else "Miss", "hit" if hits else "miss")

func receive(enemy):
	var to_enemy = enemy.position-position
	if dodge>0 or leap>0 or to_enemy.length()>enemy.reach+.54 or not clear_line(enemy.position) or enemy.facing.dot(-to_enemy.normalized())<.26:
		feedback.call("Evaded","evade")
		return
	var amount = maxf(1,enemy.data.damage-stats.armour)
	if stats.thorns: enemy.hp -= ceil(enemy.data.damage*stats.thorns/100)
	if guard and facing.dot(to_enemy.normalized())>0 and stamina>=stats.blockCost:
		stamina -= stats.blockCost
		amount = 1 if stats.iron else ceil(amount*.38)
		pulse("!8eeaff",1.13)
		feedback.call("Block  −%d" % amount,"block")
	else:
		flash()
		feedback.call("−%d HP" % amount,"hurt")
	hp = maxf(0,hp-amount)


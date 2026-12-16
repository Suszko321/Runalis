extends CharacterBody3D

const Figure = preload("res://figure.gd")
var model = Figure.new()
var hp = 100.0
var facing = Vector3.FORWARD
var home
var bubble = 0.0
var absorption = 0.0
var ward = 0.0
var ward_owner
var last_hit = 99.0

func protect(amount,enemy):
	last_hit = 0
	if bubble>0 and is_instance_valid(ward_owner):
		enemy.credit[ward_owner.uid] = true
		amount = maxf(0,amount-absorption)
	if ward>0 and is_instance_valid(ward_owner):
		enemy.credit[ward_owner.uid] = true
		pulse("!a595ff",.8)
		return ceil(amount*.74)
	return amount

func mend(patient,amount,enemies,source=""):
	if source!="": amount = (amount+self.stats.traits.get("healingPower",0))*(1+self.stats.traits.get("supportHealingPct",0)*.01)
	var maximum_hp = patient.stats.maxHp if "stats" in patient else patient.maximum
	var effective = minf(amount,maximum_hp-patient.hp)
	if patient.hp<=0 or effective<=0: return
	patient.hp += effective
	patient.pulse("!74d998",.85)
	var healer = self if "uid" in self else self.master
	var recipient = patient if "uid" in patient else patient.master
	if healer==recipient and source=="": return
	for enemy in enemies:
		if enemy.engaged and enemy.credit.has(recipient.uid) and patient.position.distance_to(enemy.position)<12:
			enemy.credit[healer.uid] = true
			enemy.contribute(healer.uid,source if self==healer else self.spec.get("source",""),effective)

var swing = 0.0

func spawn(point, role, hue):
	home = point
	position = point
	collision_layer = 2
	collision_mask = 1
	floor_snap_length = .45
	floor_max_angle = .86
	var capsule = CollisionShape3D.new()
	capsule.shape = CapsuleShape3D.new()
	capsule.shape.radius = .36
	capsule.shape.height = 1.74
	capsule.position.y = .88
	add_child(capsule)
	add_child(model)
	model.build(role,hue)

func face(direction):
	direction.y = 0
	if direction.length_squared() < .001: return
	facing = direction.normalized()
	model.rotation.y = atan2(-facing.x,-facing.z)

func walk(direction, dt):
	last_hit += dt
	ward = maxf(0,ward-dt)
	bubble = maxf(0,bubble-dt)
	velocity = direction
	velocity.y = -2 if is_on_floor() else -9
	move_and_slide()
	swing = maxf(0,swing-dt)

func clear_line(point):
	var ray = PhysicsRayQueryParameters3D.create(position+Vector3.UP,point+Vector3.UP,1)
	return get_world_3d().direct_space_state.intersect_ray(ray).is_empty()

func pulse(hue, radius):
	var ring = model.part(model,"ring",Vector3.UP*.2,Vector3.ONE*.33,hue)
	var t = create_tween()
	t.tween_property(ring,"scale",Vector3(radius*2,.45,radius*2),.27)
	t.tween_callback(ring.queue_free)

func flash():
	var base_scale = model.scale
	model.scale *= 1.063
	create_tween().tween_property(model,"scale",base_scale,.13)

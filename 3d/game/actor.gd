extends CharacterBody3D

const Figure = preload("res://figure.gd")
var model = Figure.new()
var hp = 100.0
var facing = Vector3.FORWARD
var home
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
	model.scale *= 1.063
	create_tween().tween_property(model,"scale",Vector3.ONE*(1.46 if model.heavy else 1.0),.13)


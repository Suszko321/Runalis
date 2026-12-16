extends Node3D

# Unit primitives shared by the scenery batches and articulated figures.
const GOLD = "d5a353"
const LIGHT = "ffe1a0"
const WOOD = "503533"
const OAK = "935638"
const STONE = "777788"
const TRIM = "b5aba3"
const DARK = "333346"
const BLUE = "225576"
const RED = "982f37"
const CREAM = "e0c499"
const TEAL = "207275"
const GLOW = "!ffdb7b"
const UP = Vector3.UP
var meshes = {}
var batches = {}
var use_batches = false
# Only scenery requests a physics body. Figures share this library but have
# their own actor collision and may be rebuilt on each wardrobe edit.
var solids: StaticBody3D:
	get:
		if solids==null: solids = StaticBody3D.new()
		return solids

func primitive(kind, hue):
	var key = kind + hue
	if meshes.has(key): return meshes[key]
	var mesh
	match kind:
		"box": mesh = BoxMesh.new()
		"gem":
			mesh = SphereMesh.new()
			mesh.radial_segments = 8
			mesh.rings = 4
		"ring":
			mesh = TorusMesh.new()
			mesh.inner_radius = 0.45
			mesh.outer_radius = 0.5
			mesh.rings = 32
			mesh.ring_segments = 5
		_:
			mesh = CylinderMesh.new()
			mesh.height = 1
			mesh.radial_segments = 8 if kind != "tower" else 16
			mesh.top_radius = 0 if kind == "cone" else (0.32 if kind == "taper" else 0.5)
	var mat = StandardMaterial3D.new()
	mat.albedo_color = Color(hue.trim_prefix("!"))
	mat.roughness = 0.86
	if hue.begins_with("!"): mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mesh.material = mat
	meshes[key] = mesh
	return mesh

func part(parent, kind, pos, size, hue, rot = Vector3.ZERO):
	var mesh = primitive(kind,hue)
	if use_batches and parent == self:
		if not batches.has(mesh): batches[mesh] = []
		batches[mesh].append(Transform3D(Basis.from_euler(rot).scaled_local(size),pos))
		return
	var item = MeshInstance3D.new()
	parent.add_child(item)
	item.mesh = mesh
	item.position = pos
	item.rotation = rot
	item.scale = size
	return item

func batch():
	for mesh in batches:
		var group = MultiMeshInstance3D.new()
		var m = MultiMesh.new()
		m.transform_format = MultiMesh.TRANSFORM_3D
		m.mesh = mesh
		m.instance_count = batches[mesh].size()
		for i in m.instance_count: m.set_instance_transform(i,batches[mesh][i])
		group.multimesh = m
		add_child(group)
	batches.clear()

func joint(parent, pos):
	var node = Node3D.new()
	parent.add_child(node)
	node.position = pos
	return node

func beam(parent, a, b, r, hue, kind = "box"):
	var axis = (b-a).normalized()
	var rotation_euler = Quaternion(UP,axis).get_euler()
	return part(parent,kind,(a+b)*0.5,Vector3(r,a.distance_to(b),r),hue,rotation_euler)

func wall(pos, size, rot = Vector3.ZERO, body = solids):
	var c = CollisionShape3D.new()
	c.shape = BoxShape3D.new()
	c.shape.size = size
	body.add_child(c)
	c.position = pos
	c.rotation = rot

func box(pos, size, hue, solid = false, rot = Vector3.ZERO):
	part(self,"box",pos,size,hue,rot)
	if solid: wall(pos,size,rot)

func pillar(pos,w,h,hue,kind="post"):
	part(self,kind,pos+UP*h*0.5,Vector3(w,h,w),hue)

func flag(p,hue,scale_factor=1.0):
	var k = scale_factor
	for i in 5:
		var h = (2.8-abs(i-2)*0.25)*k
		box(p+Vector3((i-2)*0.29*k,-h/2.0,0),Vector3(.3*k,h,.09),hue)
		box(p+Vector3((i-2)*0.29*k,-h+.08,0),Vector3(.3*k,.09,.12),GOLD)
	box(p,Vector3(2*k,.11,.13),GOLD)
	for s in [-1,1]:
		part(self,"box",p+Vector3(0,-1.15*k,.085*s),Vector3(.58,.58,.04)*k,LIGHT,Vector3(0,0,PI/4))
		part(self,"box",p+Vector3(0,-1.15*k,.12*s),Vector3(.32,.32,.045)*k,hue,Vector3(0,0,PI/4))
	box(p-UP*1.15*k,Vector3(.08,1.55,.33)*k,LIGHT)

func lantern(p):
	pillar(p,.42,.12,DARK)
	pillar(p+UP*.1,.34,.46,GLOW)
	pillar(p+UP*.56,.55,.3,GOLD,"cone")
	for s in [-1,1]:
		box(p+Vector3(s*.14,.33,0),Vector3(.04,.5,.23),WOOD)

func lamp(p):
	pillar(p,.4,.56,STONE)
	pillar(p,.16,2.42,WOOD)
	pillar(p+UP*2.27,.36,.12,GOLD)
	lantern(p+UP*2.39)

func light():
	var environment = WorldEnvironment.new()
	var env = Environment.new()
	var sky = Sky.new()
	var sky_mat = ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("1d223e")
	sky_mat.sky_horizon_color = Color("dc7750")
	sky_mat.sky_curve = .27
	sky_mat.sun_angle_max = 12
	sky.sky_material = sky_mat
	env.adjustment_enabled = true
	env.adjustment_contrast = 1.12
	env.adjustment_saturation = .73
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("9cafd7")
	env.ambient_light_energy = .45
	env.fog_enabled = true
	env.fog_light_color = Color("675063")
	env.fog_density = .018
	env.fog_sky_affect = .28
	environment.environment = env
	add_child(environment)
	var sun = DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-53,62,0)
	sun.light_color = Color("ffac81")
	sun.light_energy = .47
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 48
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sun.shadow_bias = .065
	add_child(sun)

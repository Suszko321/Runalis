extends Node3D
# The Blender meshes use the same rest points but export bones in a different order.
# Rebind by name so clothing and body follow one live pose.
const UP = Vector3.UP
var skeleton = Skeleton3D.new()
static var meshes = {}
static var binds = {}
var palette = {}
var joints = {}
var origin = []
var figure

func bone(label,parent,at):
	var i = skeleton.get_bone_count()
	skeleton.add_bone(label)
	var offset = at
	if parent!="":
		var index = joints[parent]
		skeleton.set_bone_parent(i,index)
		offset -= origin[index]
	skeleton.set_bone_rest(i,Transform3D(Basis.IDENTITY,offset))
	skeleton.set_bone_pose_position(i,offset)
	origin.append(at)
	joints[label] = i

func socket(label):
	var node = BoneAttachment3D.new()
	skeleton.add_child(node)
	node.bone_idx = joints[label]
	return node

func outfit(parent,label):
	var instance = MeshInstance3D.new()
	instance.name = label
	parent.add_child(instance)
	instance.mesh = meshes[label]
	if binds.has(label):
		var binding = Skin.new()
		for key in binds[label]:
			var i = joints[key]
			binding.add_bind(i,Transform3D(Basis.IDENTITY,-origin[i]))
		instance.skin = binding
		instance.skeleton = NodePath("..")
	for index in instance.mesh.get_surface_count():
		var source = instance.mesh.surface_get_material(index)
		if source.resource_name in palette:
			var mat = source.duplicate()
			mat.albedo_color = Color(palette[source.resource_name])
			mat.metallic = .26 if source.resource_name in ["Brass","Iron","Glint"] else 0
			mat.roughness = .66
			instance.set_surface_override_material(index,mat)

func build(owner_figure,role,hue,cloth,legs,plate):
	figure = owner_figure
	if meshes.is_empty():
		var library = preload("res://wardrobe.glb").instantiate()
		for m in library.find_children("*","MeshInstance3D",true,false):
			meshes[m.name] = m.mesh
			if m.skin:
				binds[m.name] = []
				for i in m.skin.get_bind_count(): binds[m.name].append(m.skin.get_bind_name(i))
		library.free()
	add_child(skeleton)
	bone("Pelvis","",Vector3.ZERO)
	bone("Spine","Pelvis",UP*.17)
	bone("Head","Spine",UP*.65)
	for i in [-1,1]:
		var t = str(i)
		var hip = Vector3(.143*i,0,0)
		var shoulder = Vector3(.329*i,.506,0)
		bone("Thigh"+t,"Pelvis",hip)
		bone("Shin"+t,"Thigh"+t,hip-UP*.427)
		bone("Foot"+t,"Shin"+t,hip-UP*.8)
		bone("Arm"+t,"Spine",shoulder)
		bone("Elbow"+t,"Arm"+t,shoulder-UP*.328)
		bone("Hand"+t,"Elbow"+t,shoulder-UP*.62)
		figure.arms.append(socket("Hand"+t))
		if plate:
			var pauldron = socket("Arm"+t)
			figure.part(pauldron,"taper",-UP*.038,Vector3(.371,.126,.42),"ba8546")
			figure.part(pauldron,"gem",UP*.036,Vector3(.384,.26,.426),"657487")
			figure.part(pauldron,"gem",UP*.085,Vector3(.337,.212,.38),"9ba3ad")
	palette = {"Boot":"513429","Brass":"ba8842","Iron":"606d7c","Glint":"adc1ce","Night":"272332","Seal":"793b34","Bone":"e5c7ab",
		"Skin":figure.skin,"Hair":figure.hair,"Eyes":figure.eyes.trim_prefix("!"),"Trousers":legs,
		"Weave":figure.coat if figure.coat!="" else cloth,"Lining":figure.lining,"Briar":"d58df2" if figure.path_id=="fae" else "58bfbd"}
	outfit(skeleton,"Wayfarer")
	outfit(skeleton,"Travelcoat")
	if role=="guard": outfit(skeleton,"Watch")
	if role in ["factor","warden","priest"] or figure.identity=="maraVell": outfit(skeleton,"Cowl")
	if role=="factor": outfit(skeleton,"Guild")
	if figure.identity=="maraVell": outfit(skeleton,"Healer")
	if figure.style not in [0,5]: outfit(skeleton,"Locks")
	if figure.gear.get("chest")=="rivetedIronCuirass" or role in ["guard","warden","fighter"]: outfit(skeleton,"Cuirass")
	if figure.gear.has("legs"): outfit(skeleton,"Greaves")
	if role=="priest" or figure.identity=="maraVell" or role=="factor" or figure.gear.get("chest")=="apprenticeRobe" or figure.vocation in ["gravecaller","waverider"]:
		if figure.gear.get("chest")=="apprenticeRobe": palette.Weave="533265"
		outfit(skeleton,"Robe")
	return [socket("Spine"),socket("Head")]

func pose(label,x,y=0.0,z=0.0):
	skeleton.set_bone_pose_rotation(joints[label],Quaternion.from_euler(Vector3(x,y,z)))

func move(phase,stride,speed,rest,swing,guard,dodge,windup,cast):
	var run = clampf((speed-4)*.21,0,1)
	pose("Spine",-.08*stride-.44*dodge+.13*windup,-.51*swing+.09*cos(phase)*stride,.018*sin(rest*2))
	pose("Head",.03*sin(rest*1.4)+.31*dodge,.18*sin(rest*.93)-.053*stride)
	for i in [-1,1]:
		var t = str(i)
		var cycle = phase+(PI if i<0 else 0.0)
		var reach = sin(cycle)*stride
		var bend = maxf(0,cos(cycle))*stride*(.65+run*.64)+dodge*.78
		pose("Thigh"+t,reach*(.55+.35*run)+bend*.54+dodge*.47)
		pose("Shin"+t,-bend)
		pose("Foot"+t,-reach*.28+bend*.36)
		var lift = .12-reach*.38-(.28*run)
		if i>0: lift += swing*(1.35 if cast else 1.08)+windup*1.36
		elif guard: lift = 1.0
		elif cast: lift += swing*.78
		pose("Arm"+t,lift,(-.5*swing if i>0 else (.54 if guard else 0.0)),i*(.14+.32*swing))
		pose("Elbow"+t,.27+.49*run+(.77 if guard else .32*swing))

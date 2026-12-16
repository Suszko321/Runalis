extends "res://world.gd"

# One fixed coordinate system. Only terrain meshes and distant props stream.
const Site = preload("res://expedition.gd")
const CELL = 72
const LEFT = -66
const RIGHT = 2170
const NORTH = -63
const SOUTH = 668
var atlas
var sites = {}
var tiles = {}
var last_cell
var lines = {}
var noise = FastNoiseLite.new()
var gap
var planner = AStarGrid2D.new()
var finds = {}
var waypoint
var last_goal

func nearby(p):
	var close = []
	var cell = Vector2i((Vector2(p.x,p.z)/CELL).floor())
	for x in range(cell.x-1,cell.x+2):
		for z in range(cell.y-1,cell.y+2):
			for item in finds.get(Vector2i(x,z),[]):
				if item.point.distance_squared_to(p)<13:
					close.append(item.id)
	return close

func setup(layout,resources):
	atlas = layout
	noise.seed = 713
	noise.frequency = .014
	noise.fractal_octaves = 2
	add_child(solids)
	add_child(gate)
	use_batches = true
	gap = location("choirRavine")
	wall(Vector3(LEFT,0,300),Vector3(1,45,800))
	wall(Vector3(RIGHT,0,300),Vector3(1,45,800))
	for z in [NORTH,SOUTH]: wall(Vector3(1050,0,z),Vector3(2300,45,1))
	# The gorge cuts the plain. Only the stone span carries travellers across.
	for z in [gap.z-403,gap.z+403]:
		wall(Vector3(gap.x,0,z),Vector3(18,48,800))
	for side in [-1,1]:
		box(gap+Vector3(side*10,-11,0),Vector3(2,22,1400),"493b50")
	box(gap-UP*22,Vector3(21,1,1400),"204558")
	rng.seed = 1771
	for line in atlas.rivers: ribbon(line,true)
	for line in atlas.roads: ribbon(line,false)
	for id in resources:
		var item = resources[id]
		var at = Vector2(item.x,item.z)
		var key = Vector2i((at/CELL).floor())
		if !finds.has(key): finds[key] = []
		var y = height(at)
		if absf(at.x)<27 and at.y>=16 and at.y<34: y = (16-at.y)/6
		finds[key].append({"point":Vector3(at.x,y,at.y),"kind":item.kind,"id":id})
	for x in range(LEFT-32,RIGHT+70,32):
		for z in [NORTH-20,SOUTH+20]: mountain(Vector3(x,-10,z))
	for z in range(NORTH-25,SOUTH+30,31):
		for x in [LEFT-24,RIGHT+24]: mountain(Vector3(x,-10,z))
	batch()
	use_batches = false
	# Low cost permanent collision for the flat valley floor, including distant AI.
	for bounds in [[LEFT,gap.x-9],[gap.x+9,RIGHT]]:
		wall(Vector3((bounds[1]+bounds[0])*.5,-3.58,300),Vector3(bounds[1]-bounds[0],1,790))
	planner.region = Rect2i(-40,-40,1140,380)
	planner.cell_size = Vector2.ONE*2
	planner.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	planner.update()
	for z in range(-35,340):
		if absf(z*2-gap.z)>2.8: planner.set_point_solid(Vector2i(roundi(gap.x/2),z))

func mountain(p):
	var h = randf_between(30,74)
	pillar(p,62,h,"404659","cone")
	pillar(p+UP*h*.84,10,h*.17,"9c9299","cone")

func location(id):
	var a = atlas.sites[id]
	return Vector3(a.east,-3,a.south)

func ribbon(line,river):
	for i in range(1,line.points.size()):
		var a = Vector2(line.points[i-1][0],line.points[i-1][1])
		var b = Vector2(line.points[i][0],line.points[i][1])
		var d = b-a
		if d.length()<.2: continue
		var width = line.width if river else 4.25
		var mid = (a+b)*.5
		var color = "345668" if river else "957054"
		var h = -3.046 if river else -3.018
		if absf(mid.x-gap.x)>d.length()*.5+12:
			box(Vector3(mid.x,h,mid.y),Vector3(width,.051,d.length()+1.1),color,false,Vector3(0,atan2(d.x,d.y),0))
			pillar(Vector3(a.x,h,a.y),width,.03,color,"tower")
		for n in range(1,ceili(d.length()/17)):
			var p = a+d.normalized()*n*17
			if !river and absf(p.x-gap.x)>14:
				var q = p+d.orthogonal().normalized()*3.4
				pillar(Vector3(q.x,-3.1,q.y),.52,.92,STONE,"taper")
				pillar(Vector3(q.x,-2.16,q.y),.33,.18,GLOW)
		var first = ((a.min(b)-Vector2.ONE*22)/CELL).floor()
		var last = ((a.max(b)+Vector2.ONE*22)/CELL).floor()
		for x in range(int(first.x),int(last.x)+1):
			for z in range(int(first.y),int(last.y)+1):
				var key = Vector2i(x,z)
				if !lines.has(key): lines[key] = []
				lines[key].append([a,b,line.name])

func clearance(p,limit=25.0):
	var dist = limit
	for line in lines.get(Vector2i((p/CELL).floor()),[]):
		dist = minf(dist,p.distance_to(Geometry2D.get_closest_point_to_segment(p,line[0],line[1])))
	return dist

func height(p):
	if p.x<35 and p.y<84: return -3.08
	var room = clearance(p)
	if room<=7: return -3.08
	for a in atlas.sites.values():
		var dist = p.distance_squared_to(Vector2(a.east,a.south))
		if dist<3600: room = minf(room,sqrt(dist)-a.length*.5-12)
	var slope = smoothstep(7,25,room)
	return -3.08+slope*(4+4*noise.get_noise_2d(p.x,p.y))

func chunk(key):
	var tile = WorldPatch.new()
	add_child(tile)
	tile.fill_patch(self,key)
	tiles[key] = tile

func visit(id):
	if sites.has(id): return sites[id]
	var a = atlas.sites[id]
	var site = Site.new()
	add_child(site)
	site.position = location(id)
	site.rotation.y = deg_to_rad(a.yaw)
	site.position -= site.basis*Vector3(0,0,-a.length*.5)
	site.open(a,true)
	sites[id] = site
	for shape in site.solids.get_children():
		var c = shape.global_position
		var box_size = (shape.global_basis*shape.shape.size).abs()
		if box_size.y<.8 or box_size.x>10 or box_size.z>16: continue
		for x in range(ceili((c.x-box_size.x*.5-.62)/2),floori((c.x+box_size.x*.5+.62)/2)+1):
			for z in range(ceili((c.z-box_size.z*.5-.62)/2),floori((c.z+box_size.z*.5+.62)/2)+1):
				planner.set_point_solid(Vector2i(x,z))
	return site

func follow(heroes):
	var cells = []
	for hero in heroes:
		var key = Vector2i((Vector2(hero.position.x,hero.position.z)/CELL).floor())
		if !cells.has(key): cells.append(key)
	if cells==last_cell: return
	last_cell = cells
	var active = {}
	for key in cells:
		for x in range(key.x-2,key.x+3):
			for z in range(key.y-2,key.y+3):
				var cell = Vector2i(x,z)
				if cell.x< -1 or cell.x>30 or cell.y< -1 or cell.y>9: continue
				active[cell] = true
				if !tiles.has(cell): chunk(cell)
	for old in tiles.keys():
		if !active.has(old):
			tiles[old].queue_free()
			tiles.erase(old)
	for id in atlas.sites:
		var d = INF
		for hero in heroes: d = minf(d,location(id).distance_to(hero.position))
		if d<212: visit(id)
		elif d>270 and sites.has(id) and sites[id].objective=="":
			sites[id].queue_free()
			sites.erase(id)

func place(p):
	var closest = 1e9
	var label = "Echoryn"
	if p.x>880: label = "Pilgrim Road"
	if p.x>1300: label = "Imperial Heartlands"
	for id in sites:
		var d = location(id).distance_to(p)
		if d<closest and d<atlas.sites[id].length*.5+14:
			label = atlas.sites[id].name
			closest = d
	if closest<1e8: return label
	var q = Vector2(p.x,p.z)
	for line in lines.get(Vector2i((q/CELL).floor()),[]):
		if q.distance_to(Geometry2D.get_closest_point_to_segment(q,line[0],line[1]))<5: return line[2]
	return label

func steer(p,goal):
	# Reach the end of the parapet before turning onto the span.
	for span in [gap,location("pilgrimCrossing")]:
		var on_deck = absf(p.x-span.x)<27 and absf(p.z-span.z)<3.2
		var destination = absf(goal.x-span.x)<26 and absf(goal.z-span.z)<3.2
		if on_deck:
			if destination: return goal
			var exit_dir = signf(goal.x-span.x) if absf(goal.x-span.x)>1 else 1
			return span+Vector3(30*exit_dir,0,0)
		var side = signf(p.x-span.x)
		if destination or (span==gap and side*(goal.x-span.x)<=0):
			if absf(p.x-span.x)>31 or absf(p.z-span.z)>2.1:
				goal = span+Vector3(side*30,0,0)
			else: return span
			break
	if p.distance_to(goal)<10: return goal
	if waypoint and last_goal==goal and waypoint.distance_to(p)>3.4 and waypoint.distance_to(p)<21: return waypoint
	last_goal = goal
	var start = Vector2i((Vector2(p.x,p.z)/2).round())
	var here = Vector2(p.x,p.z)
	var dest = here.move_toward(Vector2(goal.x,goal.z),64)
	var end = Vector2i((dest/2).round())
	if !planner.is_in_boundsv(start) or !planner.is_in_boundsv(end): return goal
	var path = planner.get_point_path(start,end,true)
	if path.size()<3: return goal
	var idx = mini(6,path.size()-1)
	for i in range(2,idx+1):
		if (path[i]-path[i-1])!=(path[1]-path[0]):
			idx = i-1
			break
	var v = path[idx]
	waypoint = Vector3(v.x,p.y,v.y)
	return waypoint

class WorldPatch extends "res://world.gd":
	func landmark(item):
		var p = item.point
		match item.kind:
			"navStone":
				pillar(p-UP*.35,1.43,.72,STONE)
				pillar(p,.94,2.12,DARK,"taper")
				pillar(p+UP*1.82,.86,.12,GOLD)
				part(self,"gem",p+UP*2.49,Vector3(.67,1.1,.67),"!66efea")
				part(self,"ring",p+UP*2.49,Vector3.ONE*1.3,GOLD,Vector3(.52,0,0))
			"ironScrap","echorynSoftwood":
				var timber = item.kind=="echorynSoftwood"
				for j in 4:
					box(p+Vector3(0,.12+j*.17,0),Vector3(1.24,.15,.52),WOOD if timber else "79929b",false,Vector3(0,j*.23,0))
				part(self,"gem",p+UP,Vector3(.14,.28,.14),GLOW)
			"campfire":
				for n in 10:
					var q = p+Vector3.RIGHT.rotated(UP,n*TAU/10)*.87
					part(self,"gem",q,Vector3(.62,.56,.61),STONE)
				for n in 5:
					var q = p+Vector3.RIGHT.rotated(UP,n*TAU/5)*.38
					pillar(q,.47,.89,"!fc6036","cone")
				pillar(p,.58,1.38,GLOW,"cone")
			_:
				var cap = item.kind=="gravecap"
				var hue = "!a4f4e7" if cap else ("!ff844b" if item.kind=="emberleaf" else "!ffcd78")
				for n in 5:
					var q = p+Vector3.RIGHT.rotated(UP,n*TAU/5)*.36
					var h = (.31 if cap else .63)+n*.08
					pillar(q-UP*.3,.09,.3+h,CREAM if cap else "638842")
					part(self,"gem",q+UP*h,Vector3(.44,.27,.44) if cap else Vector3(.17,.42,.18),hue)
				pillar(p,.76,.88,"658345","cone")

	func fill_patch(land,key):
		add_child(solids)
		add_child(gate)
		use_batches = true
		rng.seed = hash(key)
		var start = Vector2(key)*72
		var st = SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		var heights = []
		for z in 13:
			for x in 13:
				var p = start+Vector2(x,z)*6
				heights.append(Vector3(p.x,land.height(p),p.y))
		var count = 0
		for z in 12:
			for x in 12:
				var a = z*13+x
				if absf(heights[a].x+3-land.gap.x)<9: continue
				var colour = Color("454f39") if heights[a].z<220 else Color("4e5146")
				if heights[a].x>1000: colour = Color("665d49")
				for j in [0,1,13,13,1,14]:
					var v = heights[a+j]
					st.set_color(colour.lightened(randf_between(0,.075)))
					st.add_vertex(v)
					count += 1
		if count:
			st.generate_normals()
			var mesh = st.commit()
			var item = MeshInstance3D.new()
			item.mesh = mesh
			var mat = StandardMaterial3D.new()
			mat.vertex_color_use_as_albedo = true
			item.material_override = mat
			add_child(item)
			var shape = CollisionShape3D.new()
			shape.shape = mesh.create_trimesh_shape()
			solids.add_child(shape)
		for item in land.finds.get(key,[]): landmark(item)
		for i in 58:
			var q = start+Vector2(randf_between(0,72),randf_between(0,72))
			if q.x<35 and q.y<83 or absf(q.x-land.gap.x)<12: continue
			var safe = land.clearance(q)>6
			for a in land.atlas.sites.values():
				if q.distance_squared_to(Vector2(a.east,a.south))<pow(a.length*.5+9,2):
					safe = false
					break
			if !safe: continue
			var p = Vector3(q.x,land.height(q)-.31,q.y)
			if i%5==0: part(self,"gem",p,Vector3(2,1.3,1.9),STONE)
			elif i%4==0: part(self,"cone",p,Vector3(1.43,2,1.13),"737a42")
			else: pine(p,randf_between(3.2,10.4))
		batch()
		use_batches = false

extends "res://art.gd"

const GRASS = "819050"
const ROAD = "ba9468"
const PAVE = "b09781"
const SLATE = "334762"
const TILE = "9c4836"
var gate = StaticBody3D.new()
var bill = Node3D.new()
var doors = []
var rng = RandomNumberGenerator.new()
var opened = false

func build():
	use_batches = true
	rng.seed = 173
	add_child(solids)
	add_child(gate)
	light()
	terrain()
	town()
	gatehouse()
	interior(-260,true)
	interior(-285,false)
	lower_road()
	well()
	batch()
	use_batches = false

func randf_between(a,b):
	return rng.randf_range(a,b)

func terrain():
	# Two stepped terraces with continuous collision ramps under the treads.
	for level in 3:
		var front = [16,-7,-17][level]
		var back = [-3,-13,-32][level]
		var y = level*1.2
		box(Vector3(0,y-.6,(front+back)*.5),Vector3(48,1.2,front-back),PAVE,true)
		for i in (front-back)*2:
			for j in 46:
				var p = Vector3(j-22.75+(i%2)*.5,y,back+.25+i*.5)
				var color = ["a58c77","b99f83","bb9e81","b0947a","b79c82"][rng.randi_range(0,4)]
				box(p,Vector3(.98,.03,.484),color)
		if level == 2: break
		for j in 10:
			box(Vector3(0,y+j*.12-.14,back-.2-j*.4),Vector3(20,.4,.41),TRIM if j%2 else "a79892")
		ramp(0,back-2,y+.6,20,4,1.2)
		for s in [-1,1]:
			box(Vector3(s*17,y+.1,back-2),Vector3(14,2.2,4),STONE,true)
			box(Vector3(s*17,y+1.2,back-2),Vector3(14,.17,4),TRIM)
			lamp(Vector3(s*9.8,y,back+.45))
	for s in [-1,1]:
		box(Vector3(23.5*s,2,-8),Vector3(1,8,48),STONE,true)
	box(Vector3(0,4,-31),Vector3(48,6,1),STONE,true)
	ramp(0,25,-1.5,54,18,3,GRASS)
	ramp(0,25,-1.47,6.5,18,3,ROAD)
	box(Vector3(0,-3.5,56),Vector3(74,1,44),GRASS,true)
	# Keep the cart fork and valley floor open to the rest of Echoryn.
	for i in 36:
		var p = Vector3(randf_between(-32,-12),-3,randf_between(35,85))
		pine(p,randf_between(4,13))
	for i in 42:
		var x = randf_between(-32,32)
		pine(Vector3(x,1,randf_between(-40,-30)),randf_between(6,15))
	for s in [-1,1]:
		wall(Vector3(s*11,0,22),Vector3(1,12,14))
		wall(Vector3(s*24,-.6,-8),Vector3(1,8,48))
	wall(Vector3(0,-1.8,-31),Vector3(48,7,1))

func grade(z):
	return -clampf((z-16)/6.0,0,3)

func ramp(x,z,y,w,d,rise,hue=""):
	var rot = Vector3(atan2(rise,d),0,0)
	var size = Vector3(w,.3,Vector2(d,rise).length())
	var pos = Vector3(x,y,z)-Basis.from_euler(rot).y*.15
	if hue != "": box(pos,size,hue,false,rot)
	if hue != ROAD: wall(pos,size,rot)

func pine(p,h):
	pillar(p,h*.07,h*.6,WOOD)
	for j in 3:
		pillar(p+UP*h*(.18+.19*j),h*(.62-.1*j),h*.5,["204343","2b5750","406c55"][j],"cone")

func house(p,w,d,hue,roof,has_door=true):
	box(p+UP*2.65,Vector3(w,5.3,d),hue,true)
	box(p+UP*.48,Vector3(w+.16,.96,d+.16),STONE)
	var slope = .64
	for s in [-1,1]:
		var f = p+Vector3(0,0,s*(d/2.0+.05))
		for y in [1,3.14,5.12]:
			box(f+UP*y,Vector3(w+.27,.22,.24),WOOD)
		for i in range(-2,3):
			box(f+Vector3(i*w*.244,2.65,0),Vector3(.2,5.4,.25),WOOD)
		for i in [-1,1]:
			for y in [1.99,4.17]:
				var q = f+Vector3(i*w*.37,y,s*.09)
				box(q,Vector3(1.22,1.48,.13),WOOD)
				box(q+Vector3(0,0,s*.09),Vector3(.98,1.26,.1),"ffc878")
				box(q+Vector3(0,0,s*.17),Vector3(.09,1.27,.1),WOOD)
				box(q+Vector3(0,.16,s*.17),Vector3(1.1,.1,.1),WOOD)
				box(q+Vector3(0,-.76,0),Vector3(1.55,.13,.59),OAK)
			beam(self,f+Vector3(0,3.2,.08),f+Vector3(i*w*.24,5,.08),.18,WOOD)
		if has_door:
			box(f+UP*1.36,Vector3(2.22,2.85,.3),WOOD)
			for j in 6:
				box(f+Vector3((j-2.5)*.29,1.27,s*.16),Vector3(.275,2.54,.18),OAK)
			for y in [.44,2.16]: box(f+Vector3(0,y,s*.26),Vector3(1.82,.12,.12),DARK)
			lantern(f+Vector3(-1.46,1.99,s*.33))
		for i in 6:
			var a = d/2.0+.75
			var length = a/6.0
			var z = (i+.5)*length
			box(p+Vector3(0,5.02+(a-z)*slope,s*z),Vector3(w+1.05,.25,length*1.32),
				roof,false,Vector3(s*atan(slope),0,0))
		var side = p+Vector3(s*(w/2.0+.1),0,0)
		for y in [1,3.14,5.12]: box(side+UP*y,Vector3(.21,.17,d),WOOD)
		for j in [-1,0,1]:
			box(side+Vector3(0,2.6,j*d*.42),Vector3(.21,5.1,.18),WOOD)
			if j!=0:
				beam(self,side+Vector3(0,3.14,0),side+Vector3(0,5,j*d*.42),.16,WOOD)
				var window = side+Vector3(0,2,j*d*.22)
				box(window,Vector3(.16,1.55,1.4),WOOD)
				box(window+Vector3(s*.065,0,0),Vector3(.15,1.31,1.14),"db9b50")
				box(window+Vector3(s*.152,0,0),Vector3(.075,1.34,.08),WOOD)
		for j in 11:
			box(p+Vector3(s*(w/2.0-.1),5.3+j*.25,0),Vector3(.23,.26,maxf(.1,d-.8*j)),WOOD)
	box(p+UP*(5.12+(d/2.0+.75)*slope),Vector3(w+1.3,.28,.36),WOOD)
	box(p+Vector3(w*.28,6.8,1),Vector3(.88,3.3,.94),STONE)
	box(p+Vector3(w*.28,8.45,1),Vector3(1.12,.3,1.17),TRIM)

func tower(p,h,roof):
	pillar(p,5,h,STONE,"tower")
	wall(p+UP*h*.5,Vector3(4.6,h,4.6))
	for y in [0.0,.68,h*.56,h-.91,h-.3]: pillar(p+UP*y,5.4,.32,TRIM,"tower")
	for row in 11:
		for j in 16:
			var a = (j+(row%2)*.5)*TAU/16
			var center = p+Vector3(sin(a)*2.42,.58+row*.79,cos(a)*2.42)
			box(center,Vector3(.97,.76,.19),["777687","727081","807e8a"][rng.randi_range(0,2)],false,Vector3(0,a,0))
	for i in 12:
		var v = Vector3(sin(TAU*i/12),0,cos(TAU*i/12))
		for y in [h*.36,h*.77]:
			box(p+v*2.48+UP*y,Vector3(.29,1.33,.18),DARK,false,Vector3(0,TAU*i/12,0))
		box(p+v*2.33+UP*(h+.32),Vector3(.88,.93,.68),TRIM,false,Vector3(0,TAU*i/12,0))
	pillar(p+UP*h,5.8,5.5,roof,"cone")
	pillar(p+UP*(h+5.15),.19,1.72,GOLD)
	part(self,"gem",p+UP*(h+5.74),Vector3(.45,.78,.45),LIGHT)
	box(p+Vector3(.91,h+6.37,0),Vector3(1.88,.64,.1),RED)

func town():
	# Guild ledger, copper badge, pinned bills and watch lamp.
	for side in [-1,1]:
		box(Vector3(13.4+side*1.24,1.34,10.73),Vector3(.17,2.68,.17),WOOD,true)
	box(Vector3(13.4,1.55,10.73),Vector3(2.43,1.55,.16),OAK,true)
	box(Vector3(13.4,2.45,10.73),Vector3(3,.22,.68),TEAL)
	for i in 3:
		box(Vector3(12.7+i*.7,1.52,10.62),Vector3(.55,.9,.03),CREAM,false,Vector3(0,0,.11*(i-1)))
		for j in 4: box(Vector3(12.7+i*.7,1.8-j*.1,10.59),Vector3(.32,.029,.016),WOOD)
		part(self,"gem",Vector3(12.7+i*.7,1.29,10.58),Vector3(.14,.13,.06),RED)
	part(self,"ring",Vector3(13.4,2.7,10.66),Vector3.ONE*.75,GOLD,Vector3(PI/2,0,0))
	lantern(Vector3(14.64,2.65,10.73))
	house(Vector3(14,0,0),10,8,"deb17e",TILE)
	house(Vector3(-15,0,0),11,8,CREAM,SLATE)
	house(Vector3(-16,1.2,-10),10,6,"c28e69",TILE)
	house(Vector3(16,1.2,-10),10,6,"d7b586",SLATE)
	house(Vector3(-10,2.4,-25),12,8,"d6cbc1",SLATE)
	house(Vector3(6,2.4,-25),14,8,"cec0ab",TILE)
	tower(Vector3(-17,2.4,-23),11,SLATE)
	tower(Vector3(17,2.4,-24),9,TILE)
	flag(Vector3(-10,7.4,-20.7),TEAL)
	flag(Vector3(6,7.4,-20.7),RED)
	flag(Vector3(14,5,4.4),TEAL,.72)
	# Hanging copper mortar and pestle over the apothecary, and a warden's desk.
	beam(self,Vector3(11,3.7,4),Vector3(11,3.7,5.8),.16,WOOD)
	box(Vector3(11,3,5.3),Vector3(.13,1.2,1.22),TEAL)
	pillar(Vector3(11,2.71,5.3),.76,.39,GOLD,"taper")
	beam(self,Vector3(11,2.9,5.3),Vector3(11,3.46,5.63),.12,LIGHT)
	box(Vector3(6,.85,5),Vector3(2.64,.17,1.26),OAK,true)
	for i in [-1,1]:
		box(Vector3(6+i,.4,5),Vector3(.31,.83,1),WOOD)
		box(Vector3(6+i*.34,.96,5),Vector3(.78,.03,.79),CREAM,false,Vector3(0,i*.21,0))
	lantern(Vector3(5,1,5))
	for s in [-1,1]:
		lamp(Vector3(s*4,0,10))
		lamp(Vector3(s*3,1.2,-12))
		pine(Vector3(s*20,0,8),8)
	# Canvas plague awnings with gold trim and a market of striped stalls.
	for p in [Vector3(-12,0,6.5),Vector3(-17,0,7),Vector3(7,1.2,-9),Vector3(-8,1.2,-9)]:
		for i in [-1,1]:
			for j in [-1,1]:
				pillar(p+Vector3(i*1.8,0,j*1.22),.14,2.64,WOOD)
			for j in 6:
				var c = CREAM if j%2 or p.z>0 else RED
				box(p+Vector3(i,3,(j-2.5)*.52),Vector3(2.42,.13,.53),c,false,Vector3(0,0,-.43*i))
			box(p+Vector3(i*2,2.45,0),Vector3(.1,.29,3.2),GOLD)
		box(p+UP*.34,Vector3(3.1,.68,1.36),OAK,true)
		box(p+UP*.75,Vector3(3.25,.18,1.43),CREAM)
		if p.z<0:
			for j in 3:
				var tray = p+Vector3(j-1,.94,0)
				box(tray,Vector3(.93,.21,1.1),WOOD)
				for k in 12:
					part(self,"gem",tray+Vector3(k%3*.24-.24,.17,floorf(k/3.0)*.24-.36),Vector3.ONE*.26,[RED,"95a641","e37b30"][j])
	for i in 5:
		pillar(Vector3(-6+i*.62,2.4,-20.42),.36,1.48,GOLD)
		lantern(Vector3(-6+i*.62,3.88,-20.42))
	for i in 3: barrel(Vector3(-5.7+i*.93,1.2,-11.53))

func gatehouse():
	for s in [-1,1]:
		tower(Vector3(6*s,0,14),9.5,SLATE)
		box(Vector3(s*16,.9,14),Vector3(16,9,2),STONE,true)
		for j in 10:
			box(Vector3(s*(8+j*1.65),5.95,14),Vector3(.98,1.3,2.14),TRIM)
		for side in [-1,1]:
			flag(Vector3(6*s,8.81,14+side*2.62),BLUE,1.54)
		# Hinged leaves share a closed-door collider.
		var leaf = joint(gate,Vector3(3.36*s,0,14))
		doors.append(leaf)
		for i in 7:
			part(leaf,"box",Vector3(-s*(i+.5)*.48,2.54,0),Vector3(.46,5.08,.31),OAK)
		for y in [.61,2.45,4.56]:
			part(leaf,"box",Vector3(-s*1.68,y,0),Vector3(3.36,.22,.43),DARK)
	wall(Vector3(0,2.52,14),Vector3(7,5.1,.4),Vector3.ZERO,gate)
	box(Vector3(0,7.11,14),Vector3(9,3.12,2.3),STONE,true)
	for i in 15:
		var a = PI*(i+.5)/15
		box(Vector3(cos(a)*3.69,3.09+sin(a)*2.83,14),Vector3(1,.733,2.65),TRIM,false,Vector3(0,0,a))
	box(Vector3(0,8.62,14),Vector3(9,.42,2.94),TRIM)
	for j in 7: box(Vector3(j*1.32-4,9.23,14),Vector3(.74,1.12,2.45),TRIM)
	for s in [-1,1]: flag(Vector3(0,8.73,14+s*1.58),BLUE,1.17)

func open_gate():
	opened = true
	gate.collision_layer = 0
	for i in 2:
		create_tween().tween_property(doors[i],"rotation:y",(-1 if i==0 else 1)*1.55,.65)

func barrel(p):
	pillar(p,.83,1.16,OAK)
	for y in [.12,.88,1.12]: pillar(p+UP*y,.89,.08,DARK)

func interior(x,upstairs):
	var p = Vector3(x,0,0)
	box(p-UP*.22,Vector3(12,.44,12),OAK,true)
	for j in 15:
		box(p+Vector3(0,0,(j-7)*.8),Vector3(12,.02,.033),WOOD)
	for i in [-1,1]:
		box(p+Vector3(i*6,2,0),Vector3(.32,5,12),CREAM,true)
		box(p+Vector3(0,2,i*6),Vector3(12,5,.32),CREAM,true)
		for j in [-4,0,4]:
			box(p+Vector3(j,2,i*5.78),Vector3(.23,4.4,.22),WOOD)
		box(p+Vector3(0,3.78,i*5.75),Vector3(12,.24,.25),WOOD)
		box(p+Vector3(i*2.1,2.55,-5.8),Vector3(2.1,2.6,.22),GLOW)
		box(p+Vector3(i*2.1,2.55,-5.61),Vector3(.12,2.8,.14),WOOD)
		box(p+Vector3(i*2.1,2.55,-5.62),Vector3(2.19,.14,.14),WOOD)
	box(p+UP*4.52,Vector3(12,.22,12),WOOD,true)
	box(p+UP*.016,Vector3(5,.03,7),TEAL)
	for i in [-1,1]: box(p+Vector3(i*2.27,.039,0),Vector3(.07,.02,6.7),GOLD)
	for j in 3:
		box(p+Vector3(-5.22,1+j*.82,-1.4),Vector3(1,.13,6),WOOD)
		for i in 10:
			var q = p+Vector3(-5.2,1.1+j*.82,-4+i*.54)
			pillar(q,.36,.37,[TEAL,RED,OAK][(i+j)%3],"taper")
			pillar(q+UP*.36,.18,.15,GOLD)
	wall(p+Vector3(-5.22,1,-1.4),Vector3(1,3,6))
	if upstairs:
		box(p+Vector3(4,.46,-2),Vector3(2,.92,4),WOOD,true)
		box(p+Vector3(4,1,-2),Vector3(2.1,.31,4),CREAM)
		box(p+Vector3(4,1.18,-1.46),Vector3(2.14,.16,3),RED)
	else:
		box(p+Vector3(0,1.49,5.68),Vector3(2.68,3,.21),WOOD)
		box(p+Vector3(0,1.45,5.51),Vector3(2.42,2.82,.16),OAK)
		lantern(p+Vector3(-1.65,2,5.48))
	for j in 7:
		box(p+Vector3(4,.12*j,4.86-.46*j),Vector3(2,.24*j+.08,.47),WOOD)
	ramp(x+4,3.48,.82,2,3.24,1.65)
	box(p+Vector3(-3,.51,-3.9),Vector3(2,1,1.48),OAK,true)
	lantern(p+Vector3(-2.6,1.02,-3.6))
	var bulb = OmniLight3D.new()
	bulb.position = p+Vector3(0,3,0)
	bulb.omni_range = 10
	bulb.light_energy = 2.1
	bulb.light_color = Color("ffca88")
	add_child(bulb)


func lower_road():
	for z in [19,28,36,44,52]:
		var x = maxf(0,(z-34)*.5)
		lamp(Vector3(x-3.7,grade(z),z))
	# Broken cart, road signs, boundary stone, and the irrigation ditch.
	var cart = Vector3(-3.43,-3,34)
	box(cart+UP*.85,Vector3(2.65,.4,3.7),OAK,true,Vector3(0,0,-.18))
	for s in [-1,1]:
		for j in 3:
			box(cart+Vector3(s*1.23,1.37+j*.25,0),Vector3(.15,.2,3.73),WOOD)
		part(self,"ring",cart+Vector3(s*1.48,.74,0),Vector3(1.68,1.68,1.68),DARK,Vector3(0,0,PI/2))
		for i in 4:
			box(cart+Vector3(s*1.48,.74,0),Vector3(.12,.12,1.6),WOOD,false,Vector3(i*PI/4,0,0))
	barrel(cart+Vector3(.3,1,0))
	for z in [21,35]:
		var p = Vector3(3.4,grade(z),z)
		pillar(p,.29,2.51,WOOD)
		for j in 2: box(p+Vector3(.27-j*.56,2.24-j*.51,0),Vector3(1.66,.42,.19),OAK)
		pillar(p+Vector3(.81,0,.2),.87,1.28,STONE,"taper")
		if z==35:
			add_child(bill)
			bill.position = p+Vector3(-.36,1.58,-.123)
			bill.rotation.z = -.13
			bill.visible = false
			part(bill,"box",Vector3.ZERO,Vector3(.49,.58,.028),CREAM)
			for row in 4:
				part(bill,"box",Vector3(-.03,.14-row*.071,-.016),Vector3(.31-.04*(row%2),.019,.01),WOOD)
			part(bill,"gem",Vector3(.104,-.154,-.031),Vector3(.132,.137,.038),"!ce3627")
	box(Vector3(6,-2.96,46),Vector3(6.8,.08,30),ROAD,false,Vector3(0,.464,0))
	box(Vector3(11,-2.95,44),Vector3(1.8,.08,27),"42777b",false,Vector3(0,.464,0))
	pillar(Vector3(12,-3,60),22,.124,ROAD,"tower")
	for i in 720:
		var z = randf_between(17,71)
		var x = clampf((z-34)*.5,0,12)+randf_between(-11,11)
		var p = Vector3(x,grade(z),z)
		if z<57 and absf(x-11-(z-44)*.5)<1.3: continue
		if absf(x-clampf((z-34)*.5,0,12))<3.5 or p.distance_to(Vector3(12,-3,60))<11:
			part(self,"gem",p+UP*.08,Vector3(.33,.11,.21),"ab805e" if i%2 else "dcc097")
		else:
			for j in 3:
				part(self,"cone",p+Vector3(.085*j,.15,0),Vector3(.15,randf_between(.26,.76),.13),
					["6b8138","bbc25a","b39447"][j],Vector3(0,0,(j-1)*.42))
			if i%6==0: part(self,"gem",p+UP*.38,Vector3(.22,.18,.23),"ffbe42")
	# Ruined pump house on the west bank.
	for i in 7:
		for j in (6 if i<2 else (3 if i<4 else 1)):
			box(Vector3(3+i,-2.7+j*.6,53),Vector3(.97,.57,.66),STONE if j%2 else TRIM,true)
		box(Vector3(3,-1.7,53+i),Vector3(.7,2.6,.98),STONE,true)
	beam(self,Vector3(3,1.31,53),Vector3(8,-1.12,53),.42,WOOD)
	beam(self,Vector3(3,1.31,53),Vector3(3,.4,59),.42,WOOD)
	part(self,"ring",Vector3(4,-1.7,55),Vector3.ONE*3,OAK,Vector3(0,0,PI/2))
	for i in 18:
		var p = Vector3(randf_between(0,24),-3,randf_between(46,70))
		if absf(p.x-11)<6: continue
		var elbow = p+Vector3(1,randf_between(1,3),.5)
		beam(self,p,elbow,.43,"502d39","taper")
		beam(self,elbow,elbow+Vector3(.6,1,-1),.3,"502d39","cone")
		beam(self,elbow,elbow+Vector3(-1,1.2,0),.21,"502d39","cone")

func well():
	var p = Vector3(12,-2.86,61)
	wall(p+UP*.68,Vector3(3.15,1.45,3.15))
	for j in 4:
		for i in 16:
			var a = (i+j*.5)*TAU/16
			box(p+Vector3(sin(a)*1.55,.2+j*.41,cos(a)*1.55),Vector3(.61,.396,.72 if j==3 else .56),
				[STONE,"605969","827479",TRIM][(i+j)%4] if j<3 else TRIM,false,Vector3(0,a,0))
	pillar(p,2.7,1.14,"361f31","tower")
	pillar(p+UP*1.14,2.53,.03,"!fc5634","tower")
	for s in [-1,1]:
		var q = p+Vector3(1.67*s,0,0)
		box(q+UP*2.3,Vector3(.34,4.66,.42),WOOD)
		for y in [1.79,3.1,4.03]: box(q+UP*y,Vector3(.4,.18,.49),GOLD)
		beam(self,q+UP*3.5,q+Vector3(-s,4.52,0),.19,OAK)
		box(p+Vector3(0,4.96,s*.85),Vector3(5.01,.26,2.04),SLATE,false,Vector3(s*.51,0,0))
		box(p+Vector3(0,4.42,s*1.69),Vector3(5.2,.25,.21),OAK)
		lantern(q+Vector3(0,2.83,-.43))
	beam(self,p+Vector3(-2.32,3.46,0),p+Vector3(2.32,3.46,0),.28,OAK,"post")
	beam(self,p+UP*1.16,p+UP*3.46,.083,CREAM)
	flag(p+Vector3(.4,4.42,-1.78),RED,.69)
	for i in 35:
		var a = i*TAU/37
		var q = p+Vector3(sin(a)*4,.025,cos(a)*4)
		box(q,Vector3(.67,.044,.12),"!be3526",false,Vector3(0,a,0))
		if i%3 == 0:
			box(q,Vector3(.14,.056,.81),"!d94f2d",false,Vector3(0,a,0))
			pillar(q,.14,.27,RED)
			pillar(q+UP*.26,.09,.21,GLOW,"cone")
		if i%4 == 0:
			var mid = p.lerp(q,.63)+UP*randf_between(.28,1.6)
			beam(self,p+UP,mid,.39,"482335","taper")
			beam(self,mid,q-UP*.2,.31,"662941","cone")
	var glow = OmniLight3D.new()
	glow.light_color = Color("ff4925")
	glow.light_energy = 3
	glow.omni_range = 6
	glow.position = p+UP*2
	add_child(glow)

extends "res://world.gd"

# A single streamed sector owns its terrain, collision and scenery batches.
var area
var objective = ""
var marker
var wheel
var distance
var theme

func open(data):
	area = data
	distance = int(data.length)
	theme = data.theme
	rng.seed = data.id.hash()
	add_child(solids)
	add_child(gate)
	use_batches = true
	var inside = theme in ["pipes","crypt","roots"]
	var span = theme in ["bridge","ravine"]
	var depth = distance+14
	var center = Vector3(0,0,-distance*.5)
	var ground = "605368" if inside else ("878084" if theme in ["ruin","city","fort"] else GRASS)
	if span:
		causeway(center,depth)
	else:
		box(center-UP*.55,Vector3(30,1.1,depth),ground,true)
		box(center,Vector3(6.2,.048,depth),DARK if inside else ROAD)
		for side in [-1,1]:
			wall(center+Vector3(side*14,1,0),Vector3(.6,6,depth))
		for i in 370:
			var p = Vector3(randf_between(-10,10),.025,randf_between(-distance-4,4))
			var hue = "77697b" if inside else ("caa77a" if absf(p.x)<3.3 else "9caa67")
			box(p,Vector3(randf_between(.16,.65),.02,.2),hue)
	for z in [6,-distance-6]:
		wall(Vector3(0,1,z),Vector3(31,6,.8))
	if inside: vault(center,depth)
	else: valley(center,span)
	for s in [-1,1]:
		for d in range(3,distance,12):
			if !span: lamp(Vector3(s*7.3,0,-d))
		if theme in ["fort","city","garden","mill","ruin","harbour"]:
			tower(Vector3(s*6,0,-distance-3),11 if theme!="ruin" else 8,TEAL if theme=="city" else SLATE)
		if theme in ["city","garden","mill","harbour","fort","camp"]:
			for d in range(8,distance-4,14):
				if theme=="harbour" and s==1: continue
				house(Vector3(s*11,0,-d),6,7,CREAM,TEAL if theme in ["city","garden"] else TILE)
		if theme in ["fort","ruin","city","garden","glass"]:
			for d in range(3,distance,8):
				var p = Vector3(7.8*s,0,-d)
				var h = randf_between(1,7) if theme=="ruin" else 6
				pillar(p,1.2,h,TRIM,"tower")
				pillar(p+UP*h,1.6,.43,GOLD,"tower")
				if h>4: flag(p+UP*(h-.24),BLUE if s>0 else RED,.94)
		if theme=="orchard" or theme=="garden":
			for d in range(3,distance,7): tree(Vector3(s*9,0,-d),theme=="orchard")
		if theme in ["wreck","camp","pine","orchard","fen"]:
			for i in 22:
				var p = Vector3(randf_between(9,14)*s,0,randf_between(-distance,4))
				if theme!="orchard": pine(p,randf_between(4,13))
				part(self,"gem",p,Vector3(3,2,2),STONE)
	if theme=="wreck":
		for i in 4: wagon(Vector3(7 if i%2 else -7,0,-8-i*6))
		box(Vector3(4,.41,-17),Vector3(2,.82,1.05),WOOD)
		for s in [-1,1]: box(Vector3(4+s*.81,.96,-17),Vector3(.16,.32,1.16),GOLD)
	if theme=="orchard":
		house(Vector3(-8,0,-distance-3),7,6,CREAM,TILE)
		var meal = Vector3(-5,0,-9)
		box(meal+UP*.91,Vector3(2.35,.18,1.51),OAK)
		for s in [-1,1]:
			box(meal+Vector3(0,.43,s*1.29),Vector3(2.35,.18,.46),WOOD)
			for k in [-1,1]:
				box(meal+Vector3(.91*s,.44,.51*k),Vector3(.17,.9,.17),WOOD)
				box(meal+Vector3(.91*s,.22,1.29*k),Vector3(.13,.44,.17),OAK)
				var bowl = meal+Vector3(.64*s,1.01,.43*k)
				part(self,"taper",bowl+UP*.09,Vector3(.46,.18,.46),CREAM,Vector3(PI,0,0))
				pillar(bowl+UP*.18,.33,.015,"974736")
		lantern(meal+UP*1.04)
		part(self,"gem",Vector3(5,.4,-31),Vector3(1.9,1.5,1.7),"6e2635")
		for i in 7:
			var v = Vector3(cos(i*.898),0,sin(i*.898))
			beam(self,Vector3(5,.77,-31),Vector3(5,0,-31)+v*3,.36,"652139","taper")
	if theme=="ruin":
		for s in [-1,1]:
			for i in range(5):
				var p = Vector3(4*s,0,-14-i*5)
				box(p+UP*.45,Vector3(3,.16,.55),OAK)
				box(p+UP*.74-Vector3.FORWARD*.24,Vector3(3,.64,.12),WOOD)
				for k in [-1,1]: box(p+Vector3(k,.24,0),Vector3(.18,.48,.46),WOOD)
			for i in 8:
				var p = Vector3(s*3.7,0,-47-i*.95)
				pillar(p,1.3,randf_between(.35,2.7),STONE,"tower")
				if i%3==0: lantern(p+UP*2.72)
		box(Vector3(0,.64,-50),Vector3(4,1.28,1.5),TRIM)
		for s in [-1,1]: lantern(Vector3(s*1.52,1.28,-50))
	if theme=="mill": waterwheel(Vector3(-8,2.9,-35))
	if theme=="harbour": dock()
	if theme in ["mill","fen","harbour","orchard"]:
		var x = 10 if theme=="harbour" else -6
		box(Vector3(x,.03,-distance*.5),Vector3(6 if theme=="harbour" else 2,.023,depth),"35233c" if theme=="orchard" else "347783")
		for i in 68: box(Vector3(x+randf_between(-.96,.96),.05,randf_between(-distance,3)),Vector3(.36,.02,.14),"7fb5af")
	if theme in ["ruin","glass","garden","city"]:
		for d in range(8,distance,18):
			arch(-d,6.9,TRIM if theme!="glass" else "85b0ca")
	if theme=="glass":
		for i in 24:
			var p = Vector3((8 if i%2 else -8),randf_between(1,9),randf_between(-distance,1))
			part(self,"gem",p,Vector3(1,5,1),"!9afbf4" if i%3 else "726894",Vector3(.3,.2,.5))
	arch(-distance,3.6,WOOD if !inside else STONE)
	batch()
	use_batches = false

func arch(z,w,hue):
	for s in [-1,1]:
		var p = Vector3(w*s,0,z)
		box(p+UP*2.8,Vector3(.72,5.6,.9),hue,true)
		box(p+UP*4.75,Vector3(1,.32,1.1),GOLD)
		beam(self,p+UP*4,Vector3(s*(w-1.8),5.6,z),.5,hue)
		lantern(p+UP*5.86)
	box(Vector3(0,5.5,z),Vector3(w*2+.85,.55,.78),hue)
	part(self,"gem",Vector3(0,5.5,z),Vector3(1.3,2,1.2),GOLD)
	part(self,"gem",Vector3(0,5.5,z+.35),Vector3(.7,1.12,1),GLOW)

func valley(center,span):
	box(center-UP*(25 if span else 1),Vector3(240,.5,225),"346782" if span else "69784d")
	for i in 32:
		var a = i*TAU/32
		var p = center+Vector3(74*sin(a),-8,84*cos(a))
		var h = randf_between(24,61)
		pillar(p,46,h,"596782" if i%2 else "667990","cone")
		pillar(p+UP*h*.78,10,h*.23,"e1deda","cone")
	for i in 112:
		var p = Vector3(randf_between(16,41)*(1 if i%2 else -1),-2,randf_between(-distance-21,14))
		if span: pillar(p-UP*25,10,randf_between(18,41),"60556a","tower")
		else: pine(p,randf_between(6,19))
	if !span:
		for i in 28:
			pine(Vector3(randf_between(-25,25),0,-distance-randf_between(8,17)),randf_between(5,18))

func causeway(center,depth):
	var stone = theme=="ravine"
	box(center-UP*.51,Vector3(7,1,depth),STONE if stone else WOOD,true)
	for i in depth:
		box(Vector3(0,0,6.5-i),Vector3(7.1,.05,.95),TRIM if stone else OAK)
	for s in [-1,1]:
		box(center+Vector3(s*3.3,1,0),Vector3(.2,.18,depth),GOLD if stone else WOOD)
		wall(center+Vector3(s*3.3,.5,0),Vector3(.24,2,depth))
		for d in range(-5,distance+7,4):
			var p = Vector3(s*3.25,0,-d)
			pillar(p-UP*25,.54,26.42,STONE if stone else WOOD)
			lantern(p+UP*1.4)

func vault(center,depth):
	box(center+UP*9,Vector3(30,1,depth),DARK,true)
	for z in [6,-distance-6]: box(Vector3(0,4,z),Vector3(30,10,1),DARK)
	for s in [-1,1]:
		box(center+Vector3(s*11,4,0),Vector3(2,10,depth),DARK,true)
		for d in range(-4,distance+6,6):
			var p = Vector3(s*8,0,-d)
			pillar(p,1.44,9,STONE,"tower")
			for y in [0,1,6,7.7]: pillar(p+UP*y,1.85,.36,TRIM,"tower")
			if theme=="crypt":
				for y in range(4):
					box(p+Vector3(0,y*1.5+.8,-3),Vector3(1.4,1,3.6),STONE)
					box(p+Vector3(0,y*1.5+1.33,-3),Vector3(1.62,.16,3.8),TRIM)
			if theme=="roots":
				for i in 18:
					var tip = p+Vector3(-randf_between(0,6)*s,randf_between(3.6,9),randf_between(-4,4))
					beam(self,p,tip,randf_between(.13,.97),"712c48" if i%3 else WOOD,"taper")
					if i%4==0: part(self,"gem",tip,Vector3(.52,1,.52),"!fa6e52")
		if theme=="pipes":
			for y in [2,4,6]:
				beam(self,Vector3(s*8,y,5),Vector3(s*8,y,-distance-5),1.1,"ae6641","post")
			waterwheel(Vector3(s*7,3,-(18 if s<0 else 37)))
	for d in range(0,distance,9):
		box(Vector3(0,7.8,-d),Vector3(19,.9,.9),STONE)
		pillar(Vector3(0,5.75,-d),.29,2,WOOD)
		part(self,"ring",Vector3(0,5.68,-d),Vector3(3,.6,3),GOLD)
		for i in 6: lantern(Vector3(1.48*sin(i*PI/3),5.62,-d+1.48*cos(i*PI/3)))

func tree(p,burnt):
	pillar(p,.83,3.6,WOOD)
	for i in 8:
		var tip = p+Vector3(1.88*sin(i*PI/4),randf_between(3.2,6),1.88*cos(i*PI/4))
		beam(self,p+UP*1.2,tip,.33,WOOD,"taper")
		if !burnt or i%3==0:
			part(self,"gem",tip,Vector3(3,2.6,3),"a14932" if burnt else "df9d45")
		if burnt: beam(self,p,Vector3(p.x*.55,.08,p.z+randf_between(-4,4)),.25,"632945")

func wagon(p):
	box(p+UP*1.04,Vector3(2.28,.34,3.6),WOOD,true)
	for s in [-1,1]:
		for z in [-1,1]:
			var c = p+Vector3(1.28*s,.76,z)
			part(self,"ring",c,Vector3.ONE*1.5,DARK,Vector3(0,0,PI/2))
			for i in 4: box(c,Vector3(.15,.1,1.54),OAK,false,Vector3(i*PI/4,0,0))
		for y in 3: box(p+Vector3(s*1.08,1.31+y*.29,0),Vector3(.17,.25,3.6),OAK)
	barrel(p+UP*1.24)
	barrel(p+Vector3(-1.1,0,2))
	flag(p+Vector3(0,1.26,1.9),RED,.44)

func waterwheel(p):
	wheel = joint(self,p)
	for x in [-.45,.45]:
		part(wheel,"ring",Vector3(x,0,0),Vector3.ONE*5.5,WOOD,Vector3(0,0,PI/2))
	for i in 16:
		var v = Vector3(0,sin(i*PI/8),cos(i*PI/8))
		beam(wheel,Vector3.ZERO,v*2.7,.18,WOOD)
		part(wheel,"box",v*2.7,Vector3(1.23,.46,.3),OAK,Vector3(-i*PI/8,0,0))
	part(wheel,"post",Vector3.ZERO,Vector3(1.2,1.7,1.2),GOLD,Vector3(0,0,PI/2))

func dock():
	var p = Vector3(10,0,-33)
	box(p+UP*.93,Vector3(4,1.86,19),WOOD,true)
	for s in [-1,1]:
		box(p+Vector3(1.94*s,2,0),Vector3(.2,.73,19),OAK)
		for z in range(-8,9,2): lantern(p+Vector3(1.9*s,2.38,z))
	pillar(p,.43,14,WOOD)
	for i in 10:
		box(p+Vector3(0,5+i*.74,sin(i*.35)),Vector3(7-i*.35,.81,.19),CREAM if i%3 else RED)
	pillar(Vector3(9,0,-16),3,6,TRIM,"tower")
	pillar(Vector3(9,6,-16),3.3,2,DARK,"tower")
	pillar(Vector3(9,8,-16),4,3,TEAL,"cone")

func show_object(m,point):
	if marker: marker.queue_free()
	marker = joint(self,point-position)
	objective = m.id
	if m.role=="gate":
		flag(point-position+Vector3(2,5.25,0),TEAL,.96)
	elif m.role=="note":
		if m.id in ["familyTable","rootPulse","act1RelicCradle"]: return
		if m.id=="blackIrrigation":
			part(marker,"ring",UP*.09,Vector3(1.3,.33,1.3),"!c53c7d")
			return
		if "Chime" in m.id:
			part(marker,"taper",UP*1.63,Vector3(1.34,1.28,1.34),GOLD)
			part(marker,"post",UP*1.03,Vector3(1.51,.12,1.51),LIGHT)
			part(marker,"gem",UP*.94,Vector3(.26,.38,.26),DARK)
			part(marker,"post",UP*4.5,Vector3(.16,5,.16),WOOD)
			return
		if "Glass" in m.id or m.id=="stillStar":
			part(marker,"ring",UP*1.63,Vector3.ONE*2.4,GOLD,Vector3(PI/2,0,0))
			part(marker,"gem",UP*1.63,Vector3(1.87,1.87,.35),"!9ceafb")
			return
		part(marker,"tower",UP*.4,Vector3(.94,.8,.94),STONE)
		part(marker,"tower",UP*.82,Vector3(1.12,.15,1.12),GOLD)
		if "Regulator" in m.id or "Valve" in m.id or "Return" in m.id:
			part(marker,"ring",UP*1.43,Vector3.ONE,RED,Vector3(PI/2,0,0))
			for i in 4: part(marker,"box",UP*1.43,Vector3(.09,1,.12),GOLD,Vector3(0,0,i*PI/4))
		elif "relic" in m.id:
			part(marker,"gem",UP*1.56,Vector3(.7,1.2,.7),"!79faff")
		else:
			part(marker,"box",UP*.97,Vector3(.69,.09,.48),CREAM,Vector3(.21,.38,0))
			part(marker,"post",Vector3(.18,1.04,.1),Vector3(.19,.08,.19),RED)
	if m.id=="steamhall.voyage": pillar(Vector3(9,6,-16),3.4,2,GLOW,"tower")

func _process(dt):
	if wheel: wheel.rotate_x(dt*.38)


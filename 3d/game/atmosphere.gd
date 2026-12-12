extends "res://art.gd"

# Wind-blown ash, torch embers and rooks over the valley. A single batch per
# particle material keeps draw calls independent of particle count.
var wind = 0.0
var anchor
var clouds = []
var flock = []
var fires = []

func setup(hero):
	anchor = hero
	for i in 2:
		var draw = MultiMeshInstance3D.new()
		var m = MultiMesh.new()
		m.transform_format = MultiMesh.TRANSFORM_3D
		m.mesh = primitive("gem","b3a299" if i==0 else "!f59149")
		m.instance_count = 148 if i==0 else 34
		draw.multimesh = m
		draw.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(draw)
		clouds.append(draw)
	for i in 8:
		var bird = joint(self,Vector3.ZERO)
		part(bird,"gem",Vector3.ZERO,Vector3(.17,.16,.58),"181423")
		var wings = []
		for s in [-1,1]:
			var wing = joint(bird,Vector3.ZERO)
			part(wing,"box",Vector3(.32*s,0,0),Vector3(.72,.062,.27),"181423")
			part(wing,"box",Vector3(.82*s,0,.13),Vector3(.48,.047,.16),"181423",Vector3(0,-.51*s,0))
			wings.append(wing)
		flock.append([bird,wings])
	for s in [-1,1]:
		brazier(Vector3(s*3.62,0,11.65))
		brazier(Vector3(s*4.85,-3,38))
		brazier(Vector3(s*7.65,2.4,-18))
	brazier(Vector3(7.18,-3,57.2))
	brazier(Vector3(18.6,-3,63.8))

func brazier(p):
	pillar(p,.63,.86,DARK)
	pillar(p+UP*.12,.78,.11,STONE)
	part(self,"taper",p+UP*.91,Vector3(1.06,.5,1.06),WOOD,Vector3(PI,0,0))
	pillar(p+UP*1.13,1.1,.12,DARK)
	var flame = joint(self,p+UP*1.26)
	for i in 7:
		var loc = Vector3(sin(i*.897)*.25,.26,cos(i*.897)*.25)
		part(flame,"cone",loc,Vector3(.35,.64+.18*(i%3),.38),"!ff672b",Vector3(-loc.z,0,loc.x))
	part(flame,"cone",UP*.46,Vector3(.68,1.12,.68),"!ffe08b")
	var glow = OmniLight3D.new()
	add_child(glow)
	glow.position = p+UP*1.78
	glow.light_color = Color("ff7033")
	glow.omni_range = 5.1
	fires.append([flame,glow])

func step(dt,indoors,below):
	wind += dt
	for i in fires.size():
		var f = fires[i]
		f[1].visible = anchor.position.distance_squared_to(f[1].position)<800
		if !f[1].visible: continue
		var strength = 1+sin(wind*9+i)*.13+sin(wind*17+i)*.11
		f[0].scale.y = strength
		f[0].rotation.z = .14*sin(wind*5+i)
		f[1].light_energy = 2.8*strength
	for i in flock.size():
		var bird = flock[i][0]
		bird.visible = !indoors and !below
		if !bird.visible: continue
		var a = wind*.29+i*.22
		bird.position = Vector3(18*sin(a),12+sin(a*3)+i*.35,18*cos(a)+(378 if anchor.position.z>300 else 15))
		bird.rotation.y = a-PI/2
		var beat = sin(wind*7.5+i*2)*.48
		flock[i][1][0].rotation.z = beat
		flock[i][1][1].rotation.z = -beat
	for j in clouds.size():
		var draw = clouds[j]
		draw.visible = !indoors
		if indoors: continue
		draw.position = anchor.position
		var m = draw.multimesh
		var scale_factor = Vector3(.027,.04,.025) if j==0 else Vector3(.028,.062,.027)
		for k in m.instance_count:
			var i = k+j*53
			var x = fposmod(i*13.23+wind*1.48-anchor.position.x,27)-13.5
			var z = fposmod(i*8.63+wind*.42-anchor.position.z,25)-12.5
			var y = fposmod(i*4.24+wind*(-.89 if j==0 else 1.18)-anchor.position.y,10)-1
			var p = Vector3(x+sin(wind+i)*.48,y,z+cos(wind+i)*.31)
			m.set_instance_transform(k,Transform3D(Basis.IDENTITY.scaled(scale_factor),p))


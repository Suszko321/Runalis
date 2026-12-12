extends "res://art.gd"

var skin = "bf805b"
var hair = "352930"
var style = 0
var eyes = "333346"
var torso
var legs = []
var arms = []
var cape
var mace
var shield
var animal = false
var phase = 0.0
var rest = 0.0
var heavy = false
var metal = "a6b2c0"
var steel = "48596c"

func build(role,hue=BLUE):
	torso = joint(self,UP*.9)
	animal = role in ["hound","beast"]
	if animal: beast(role=="beast")
	else: person(role,hue)
	# Ground contact remains visible under roofs.
	part(self,"post",Vector3(0,.025,0),Vector3(.91,.025,.78),"604943")

func person(role,hue):
	var knight = role in ["hero","fighter","guard"]
	var trim = GOLD if role != "fighter" else "bd6841"
	var face = skin
	for i in [-1,1]:
		var leg = joint(torso,Vector3(i*.153,0,0))
		legs.append(leg)
		part(leg,"taper",Vector3(0,-.24,0),Vector3(.24,.48,.26),DARK)
		part(leg,"post",Vector3(0,-.64,0),Vector3(.22,.39,.24),WOOD)
		part(leg,"box",Vector3(0,-.79,-.053),Vector3(.217,.175,.35),"302937")
		if knight:
			part(leg,"taper",Vector3(0,-.58,0),Vector3(.26,.35,.27),steel)
			part(leg,"gem",Vector3(0,-.44,-.117),Vector3(.235,.26,.15),trim)
		var arm = joint(torso,Vector3(.365*i,.527,0))
		arms.append(arm)
		part(arm,"post",Vector3(0,-.22,0),Vector3(.225,.44,.225),hue)
		part(arm,"post",Vector3(0,-.47,-.04),Vector3(.194,.31,.226),metal if knight else WOOD,Vector3(.29,0,0))
		part(arm,"gem",Vector3(0,-.64,-.1),Vector3(.21,.22,.227),WOOD if knight else face)
		if knight:
			part(arm,"gem",Vector3(0,.01,0),Vector3(.49,.38,.53),trim)
			part(arm,"gem",Vector3(0,.063,0),Vector3(.485,.36,.53),steel)
			part(arm,"gem",Vector3(0,.126,0),Vector3(.39,.26,.43),metal)
	part(torso,"taper",UP*.34,Vector3(.83,.62,.56),steel if knight else hue,Vector3(PI,0,0))
	part(torso,"taper",-UP*.115,Vector3(.74,.4,.57),hue)
	part(torso,"post",UP*.066,Vector3(.69,.143,.52),WOOD)
	part(torso,"box",Vector3(0,.051,-.262),Vector3(.2,.15,.04),trim)
	part(torso,"box",Vector3(0,.37,-.24),Vector3(.28,.54,.054),hue)
	part(torso,"post",UP*.634,Vector3(.59,.119,.53),trim)
	if knight and style==0:
		part(torso,"gem",UP*.894,Vector3(.51,.64,.51),metal)
		part(torso,"post",UP*.867,Vector3(.493,.28,.51),steel)
		part(torso,"post",UP*.93,Vector3(.516,.092,.522),trim)
		part(torso,"box",Vector3(0,.857,-.245),Vector3(.34,.063,.061),DARK)
		part(torso,"box",Vector3(0,.822,-.278),Vector3(.062,.31,.054),trim)
		part(torso,"gem",UP*1.14,Vector3(.105,.316,.55),hue)
		part(torso,"gem",Vector3(0,1.14,.23),Vector3(.117,.24,.41),hue,Vector3(.54,0,0))
	else:
		part(torso,"gem",UP*.89,Vector3(.46,.55,.44),face)
		if style!=5: part(torso,"gem",UP*1.037,Vector3(.51,.37,.5),hair if knight and style!=4 else (WOOD if role=="villager" else hue))
		if style==2: part(torso,"taper",Vector3(0,.75,.17),Vector3(.57,.78,.37),hair)
		if style==6:
			part(torso,"gem",Vector3(0,1.1,.24),Vector3(.31,.29,.32),hair)
			part(torso,"post",Vector3(0,1.01,.3),Vector3(.16,.07,.16),GOLD)
			part(torso,"taper",Vector3(0,.84,.37),Vector3(.21,.36,.25),hair,Vector3(-.35,0,0))
		if style in [1,2,6]:
			for k in 6:
				part(torso,"gem",Vector3((k-2.5)*.074,1.014+sin(k*1.2)*.026,-.14),Vector3(.13,.16,.17),hair)
		if style==3: part(torso,"gem",UP*1.23,Vector3(.17,.37,.54),hair)
		if style==4: part(torso,"gem",Vector3(0,.93,.13),Vector3(.69,.78,.62),hue)
		for i in [-1,1]:
			part(torso,"box",Vector3(.088*i,.899,-.207),Vector3(.06,.044,.027),eyes)
			part(torso,"box",Vector3(.088*i,.941,-.205),Vector3(.084,.019,.027),hair,Vector3(0,0,.13*i))
			if style not in [1,3,5]: part(torso,"post",Vector3(.207*i,.83,.039),Vector3(.103,.41,.32),hair if style==2 else (WOOD if role=="villager" else hue))
		if role=="priest":
			part(torso,"taper",UP*1.22,Vector3(.51,.36,.53),CREAM)
			part(torso,"post",UP*1.1,Vector3(.52,.11,.53),GOLD)
		if role=="warden": part(torso,"gem",Vector3(0,.746,-.107),Vector3(.43,.37,.32),WOOD)
	cape = joint(torso,Vector3(0,.61,.258))
	for j in 7:
		var h = 1.18-abs(j-3)*.052
		part(cape,"box",Vector3((j-3)*.094,-h*.5,abs(j-3)*-.015),Vector3(.098,h,.063),hue)
		part(cape,"box",Vector3((j-3)*.094,-h+.054,abs(j-3)*-.015),Vector3(.098,.048,.085),trim)
	part(cape,"box",Vector3(0,-.42,.047),Vector3(.297,.297,.037),trim,Vector3(0,0,PI/4))
	part(cape,"box",Vector3(0,-.42,.073),Vector3(.178,.178,.031),hue,Vector3(0,0,PI/4))
	part(cape,"box",Vector3(0,-.468,.093),Vector3(.041,.68,.028),LIGHT)
	if knight:
		mace = joint(arms[1],Vector3(0,-.622,-.116))
		mace.rotation = Vector3(-.64,-.59,0)
		beam(mace,Vector3(0,0,.26),Vector3(0,0,-.883),.086,WOOD,"post")
		part(mace,"gem",Vector3(0,0,-.8),Vector3(.33,.33,.42),metal)
		for i in 3:
			part(mace,"box",Vector3(0,0,-.8),Vector3(.42,.066,.31),trim,Vector3(0,0,i*PI/3))
		shield = joint(arms[0],Vector3(-.15,-.51,-.19))
		for i in 3:
			part(shield,"post",Vector3(-.045*i,0,0),Vector3(.85-i*.13,.083,1.05-i*.14),[trim,steel,hue][i],Vector3(0,0,PI/2))
		part(shield,"box",Vector3(-.16,0,0),Vector3(.076,.335,.335),trim,Vector3(PI/4,0,0))

func beast(big):
	heavy = big
	if big: scale = Vector3.ONE*1.46
	var fur = "392537" if big else "57464a"
	var mane = "652f3a" if big else "40323a"
	part(torso,"gem",Vector3.ZERO,Vector3(.76,.79,1.55),fur)
	part(torso,"gem",Vector3(0,.19,-.5),Vector3(.91,1,.86),mane)
	part(torso,"gem",Vector3(0,.28,-.93),Vector3(.71,.67,.76),fur)
	part(torso,"box",Vector3(0,.165,-1.29),Vector3(.41,.28,.42),mane)
	part(torso,"box",Vector3(0,.21,-1.53),Vector3(.29,.14,.1),DARK)
	for i in [-1,1]:
		for s in [-1,1]:
			var leg = joint(torso,Vector3(i*.235,-.06,s*.51))
			legs.append(leg)
			part(leg,"taper",-UP*.27,Vector3(.279,.56,.33),mane,Vector3(PI,0,0))
			part(leg,"post",-UP*.66,Vector3(.187,.32,.22),fur)
			part(leg,"gem",Vector3(0,-.748,-.09),Vector3(.28,.21,.44),DARK)
		part(torso,"cone",Vector3(i*.215,.655,-.86),Vector3(.26,.47,.22),fur)
		part(torso,"gem",Vector3(i*.212,.36,-1.198),Vector3(.16,.116,.116),"!ff5023")
		part(torso,"cone",Vector3(i*.16,.037,-1.429),Vector3(.079,.241,.08),CREAM,Vector3(PI,0,0))
		for j in (5 if big else 2):
			var base = Vector3(.25*i,.42,-.69+j*.28)
			beam(torso,base,base+Vector3(.19*i,.61-j*.07,.27),.21,RED if j%2 else CREAM,"cone")
	beam(torso,Vector3(0,.04,.5),Vector3(0,.38,1.26),.26,mane,"taper")

func animate(dt,speed,swing=0.0,guard=false,dodge=0.0,leap=0.0,windup=0.0):
	phase += dt*speed*2.61
	rest += dt
	var stride = clampf(speed*.24,0,1)
	var step = sin(phase)*stride
	torso.position.y = .9 + .036*absf(step) + sin(rest*2.8)*.011 + sin(leap*PI)*1.59 - sin(dodge*PI)*.43
	torso.rotation.x = -.1*stride + windup*.25 - swing*.38 - sin(dodge*PI)*.84
	torso.rotation.y = -swing*.86
	for i in legs.size(): legs[i].rotation.x = step*.63*(1 if i in [0,3] else -1)
	if animal: return
	cape.rotation.x = -.18 - stride*.39 + sin(rest*4)*.07
	arms[1].rotation.x = .21 + step*.35 + swing*1.72 + windup*1.66 + leap*2
	arms[1].rotation.z = -.07 + swing*.83
	arms[0].rotation.x = 1.22 if guard else .23-step*.36
	arms[0].rotation.y = -.24 if guard else 0
	if mace: mace.rotation.x = -.64 + swing*.7
	if shield: shield.rotation.y = -1.09 if guard else -.32

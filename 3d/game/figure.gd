extends "res://art.gd"

var rig
var identity = ""
var vocation = ""
var path_id
var weapon_style = ""
var gear = {}
var casting = false
var coat = ""
var lining = "b57648"
var skin = "bf805b"
var hair = "352930"
var style = 0
var eyes = "333346"
var torso
var legs = []
var arms = []
var wings = []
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
	var knight = role=="hero"
	var officer = role=="warden" or role=="guard"
	var mara = identity=="maraVell"
	var cardinal = identity=="lightwardenCaelen"
	var cleric = role=="priest"
	var fae = path_id=="fae"
	var plate = gear.has("chest") and gear.chest=="rivetedIronCuirass" or officer or role=="fighter" or (vocation=="oathkeeper" and !gear.has("chest"))
	var cloth = "586474" if plate else hue
	if gear.get("chest")=="apprenticeRobe": cloth = "593f67"
	if !knight:
		style = 1
		match role:
			"guard": style = 0
			"golem": skin = "73472e"; eyes = "ffbd39"; style = 5; coat = "513426"
			"fairy": hair = "eebabf"; skin = "bd987b"; style = 6; coat = "914197"
			"warden": hair = "8d8073"; style = 6
			"factor": hair = "c09254"; skin = "88533e"; style = 3
			"hollow": skin = "868668"; style = 5; eyes = "!ff873e"
			"priest": hair = "b0a28d"; style = 2 if cardinal else 6
			"villager":
				style = 2 if mara else [1,4,6,2][absi(identity.hash())%4]
				hair = "743727" if mara else "452d28"
				skin = "d8a075" if mara else "ab7153"
	match identity:
		"home": hair = "c2bb9b"; style = 6; skin = "ad7250"
		"steamhall-orrin": hair = "753b2b"; style = 5; skin = "935e44"
		"steamhall-ida": hair = "baa997"; style = 2
		"steamhall-kit": hair = "a45932"; style = 1
	if gear.has("helm"): style = 0
	if knight and style==0 and vocation!="oathkeeper" and !gear.has("helm"): style = 4
	rig = preload("res://humanoid.gd").new()
	torso.add_child(rig)
	var parts = rig.build(self,role,hue,cloth,"71788a" if gear.has("legs") else "332939",plate)
	var chest = parts[0]
	var head = parts[1]
	var trim = "ce9958" if role!="fighter" else "b3673e"
	for i in [-1,1]:
		if mara or fae or role=="factor": part(head,"gem",Vector3(.19*i,.106,-.027),Vector3(.036,.077,.041),GOLD)
	if role=="guard":
		torso.scale = Vector3(1.12,1.05,1)
	elif style==0:
		var armour = "654437" if gear.has("helm") else "858e9b"
		part(head,"gem",UP*.318,Vector3(.49,.41,.49),armour)
		part(head,"taper",UP*.264,Vector3(.52,.068,.52),trim)
		if !gear.has("helm"):
			part(head,"box",Vector3(0,.135,-.221),Vector3(.052,.201,.063),steel)
			for i in [-1,1]: part(head,"box",Vector3(i*.201,.102,-.078),Vector3(.067,.25,.211),steel)
			if officer: part(head,"cone",UP*.62,Vector3(.154,.371,.18),"863c35")
	else:
		if style!=5:
			var locks = hue if style==4 else hair
			for i in [-1,1]:
				part(head,"gem",Vector3(.177*i,.209,.071),Vector3(.119,.305,.256),locks)
			if style==2 or style==4:
				part(head,"taper",Vector3(0,.034,.139),Vector3(.47,.62,.26),locks)
				for i in [-1,1]: part(head,"post",Vector3(.193*i,.027,-.098),Vector3(.093,.455,.122),locks)
			if style==6:
				part(head,"gem",Vector3(0,.39,.218),Vector3(.257,.211,.26),locks)
				part(head,"post",Vector3(0,.333,.224),Vector3(.171,.068,.171),trim)
			if style==3: part(head,"gem",UP*.45,Vector3(.135,.27,.401),locks)
	if mara: torso.scale = Vector3(.89,.96,1)
	if role=="factor": torso.scale = Vector3(1.22,.95,1.17)
	if role=="warden": torso.scale = Vector3(1.14,1.08,1)
	if role=="warden" or cardinal:
		part(head,"taper",Vector3(0,-.042,-.081),Vector3(.346,.265,.226),hair,Vector3(PI,0,0))
		part(head,"gem",Vector3(0,.093,-.175),Vector3(.221,.046,.071),hair)
	if cardinal:
		part(head,"taper",UP*.56,Vector3(.522,.512,.51),CREAM,Vector3(PI,0,0))
		part(head,"post",UP*.38,Vector3(.472,.093,.473),GOLD)
		part(head,"box",Vector3(0,.54,-.227),Vector3(.065,.373,.073),GOLD)
	if cleric or mara or role=="factor" or gear.get("chest")=="apprenticeRobe" or vocation in ["gravecaller","waverider"]:
		if cleric or mara:
			part(chest,"box",Vector3(0,-.12,-.224),Vector3(.33,.98,.056),CREAM)
			for i in [-1,1]: part(chest,"box",Vector3(i*.143,-.12,-.259),Vector3(.037,.971,.023),hue)
	part(torso,"post",UP*.043,Vector3(.579,.12,.456),WOOD)
	part(torso,"box",Vector3(0,.047,-.232),Vector3(.161,.103,.039),trim)
	beam(chest,Vector3(-.284,.367,-.153),Vector3(.233,-.116,-.203),.085,WOOD)
	part(chest,"gem",Vector3(-.145,.271,-.207),Vector3(.108,.12,.05),trim)
	if role in ["factor","villager","warden"] or vocation=="fellhunter":
		part(torso,"box",Vector3(.284,-.016,.115),Vector3(.236,.257,.23),"764433")
		part(torso,"box",Vector3(.284,.057,.115),Vector3(.246,.095,.247),"ad7146")
		if mara or identity=="orrakaiWellStoresAttendant":
			for i in 3: part(torso,"gem",Vector3(-.29,-.041,-.128+i*.108),Vector3(.094,.187,.094),["77b7ac","bf8749","a4b758"][i])
	cape = joint(chest,Vector3(0,.386,.218))
	if knight or officer or cleric or role=="factor":
		for j in range(-3,4):
			var h = (.58 if role=="guard" or vocation=="fellhunter" else 1.12)-abs(j)*.065
			if fae: h = .61+abs(j)*.093
			part(cape,"box",Vector3(j*.084,-h*.5,.035*cos(j*1.45)),Vector3(.092,h,.058),hue)
			part(cape,"box",Vector3(j*.084,-h+.045,.035*cos(j*1.45)),Vector3(.094,.042,.068),trim)
		part(cape,"box",Vector3(0,-.333,.085),Vector3(.196,.196,.03),trim,Vector3(0,0,PI/4))
		part(cape,"box",Vector3(0,-.333,.109),Vector3(.119,.119,.024),hue,Vector3(0,0,PI/4))
	if path_id=="petalknight":
		for side in [-1,1]:
			var rose = joint(chest,Vector3(.32*side,.39,.08))
			for i in 7:
				var theta = i*TAU/7
				part(rose,"gem",Vector3(.132,.065,.04).rotated(Vector3.UP,theta),Vector3(.24,.23,.15),"ad1738" if i%2 else "e43756",Vector3(0,theta,.63))
			part(rose,"gem",Vector3.UP*.13,Vector3.ONE*.133,GOLD)
			part(rose,"cone",Vector3(.18*side,.14,.024),Vector3(.081,.34,.08),GOLD,Vector3(0,0,-.53*side))
	elif fae or vocation=="thornbinder":
		var fan = joint(chest,Vector3.ZERO)
		wings.append(fan)
		for i in [-1,1]:
			for j in 2:
				part(fan,"gem",Vector3(i*(.32+j*.078),.301-j*.37,.287),Vector3(.308,.626-j*.12,.069),"b176c3" if fae else "688044",Vector3(0,0,i*(-.74-j*1.62)))
				part(fan,"gem",Vector3(i*(.35+j*.078),.326-j*.39,.325),Vector3(.128,.334,.036),"!f1b1fc" if fae else GOLD,Vector3(0,0,i*(-.74-j*1.62)))
	if vocation=="lightbringer" or cardinal: part(chest,"ring",Vector3(0,.767,.286),Vector3.ONE*.78,trim,Vector3(PI/2,0,0))
	if vocation=="gravecaller" or role=="hollow":
		for i in range(-3,4): part(chest,"cone",Vector3(.091*i,.442,.159),Vector3(.108,.269,.121),CREAM,Vector3(0,0,-.22*i))
	if vocation=="waverider":
		for i in [-1,1]: part(chest,"gem",Vector3(i*.317,.409,0),Vector3(.393,.192,.491),"43b9c6")
	if vocation=="fellhunter":
		for j in 4: beam(chest,Vector3(.137,.055,.319),Vector3(.26+j*.048,.715,.329),.037,OAK)
	mace = joint(arms[1],Vector3.ZERO)
	shield = joint(arms[0],Vector3.ZERO)
	var weapon = weapon_style if knight else ("sword" if officer or role=="fighter" else ("staff" if cleric else ""))
	if weapon!="" and weapon!="unarmed": rig.outfit(mace,weapon.capitalize())
	if gear.has("trinket") or role=="guard":
		shield.position.x = -.1
		rig.outfit(shield,"Shield")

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
	rig.move(phase,stride,speed,rest,swing,guard,sin(dodge*PI),windup,casting)
	if weapon_style in ["staff","bow","scythe"]: mace.rotation.x = -.45-swing*.32
	else: mace.rotation = Vector3(-.64+swing*.78,.27,0)
	shield.rotation.y = -1.09 if guard else -.32

extends Node3D

const World = preload("res://world.gd")
const Expedition = preload("res://expedition.gd")
const Player = preload("res://player.gd")
const Enemy = preload("res://enemy.gd")
const Figure = preload("res://figure.gd")
const UP = Vector3.UP
const POINTS = {
	"guildBoard":Vector3(12.2,0,9.35),"guildClue":Vector3(2.7,-3,34.6),"quarry":Vector3(16,-3,34),
	"trailhead":Vector3(3.4,-3,35),
	"bend":Vector3(6.5,-3,47), "wellTrack":Vector3(14,-3,55), "east":Vector3(16,-3,61), "square":Vector3(2,0,8),
	"market":Vector3(-1,1.2,-11), "shopLane":Vector3(10,0,8),
	"maraVell":Vector3(-260,0,-1.5), "down":Vector3(-256,0,3.8),
	"up":Vector3(-281,0,3.8), "shopDoor":Vector3(-285,0,5.4), "retort":Vector3(14,0,4.6),
	"wardenMael":Vector3(6,0,6.38), "orrakaiSickVillager":Vector3(-9,0,6.3),
	"orrakaiWellStoresAttendant":Vector3(-4,1.2,-10), "orrakaiWaterDistribution":Vector3(-6,0,.51),
	"orrakaiLowerGateGuard":Vector3(-1,0,.42), "lightwardenCaelen":Vector3(-8,2.4,-19),
	"covenantHealingRite":Vector3(-4,2.4,-19), "act1MarkedVillager":Vector3(-1,2.4,-19),
	"orrakaiSouthGate":Vector3(0,0,13), "cart":Vector3(0,-3,34),
	"oldWellPlagueAnimal":Vector3(3.5,-3,41), "oldWellLastDawnFighter":Vector3(11,-3,54),
	"oldWellLastDawnRitualist":Vector3(16,-3,58), "oldWellRedWax":Vector3(10,-2.86,59),
	"oldWellBurnedCloth":Vector3(13.8,-2.86,58.4), "oldWellRitualMarking":Vector3(16,-2.86,61.4),
	"oldWellPatrolEvidence":Vector3(14,-2.86,64), "oldWellBrokenLantern":Vector3(16,-2.86,58)
}
const SPAWNS = {
	"upstairs":Vector3(-260,.1,.46), "shop":Vector3(-283,.1,2.4),
	"town":Vector3(14,.1,6.8), "road":Vector3(0,-2.4,32), "arena":Vector3(5,-2.8,45)
}
var world = World.new()
var party = preload("res://party.gd").new()
var player = Player.new()
var chapter
var actors = {}
var enemies = []
var clues = {}
var points = POINTS.duplicate()
var zone
var rite_light
var at_rite = false
var time = 0.0
var targets
var stage
var config
var dead = false
var sector
var inside = false
var land = preload("res://land.gd").new()
var air = preload("res://atmosphere.gd").new()
var track_timer = 0.0
var last_position
var first_frame = true
var pin
var aim
var hunt
const PORTS = {"home":"steamhall","landing":"lanternBank","reed":"reedCut","fen":"cinderQuay"}
var berths = false
var built = {}
var hall_state = {}
var furnishings
var quarry = []
var hunt_serial = 0
var next_pack = 0.0
var patrols = {}
var rest_until = {}
var spawn_clock = 0.0

func _ready():
	chapter = JavaScriptBridge.get_interface("chapter")
	if !chapter: return
	config = JSON.parse_string(chapter.start())
	add_child(world)
	world.build()
	add_child(land)
	land.setup(config.atlas,config.resources)
	rest_until = config.get("pack",{}).get("timers",{})
	npc("guildBoard","factor","895930")
	points.exchange = Vector3(8.6,0,9.3)
	npc("exchange","factor","396b64")
	for key in PORTS:
		var loc = land.location(PORTS[key])
		points[key] = loc+Vector3(2.2,0,0)
		npc(key,"factor","245f77" if key=="home" else "844637")
		var post = world.joint(world,points[key]+Vector3(1,0,0))
		world.part(post,"post",UP*1.4,Vector3(.14,2.8,.14),"664632")
		world.part(post,"box",Vector3(.37,2.25,0),Vector3(.81,.92,.08),"194d68")
		world.part(post,"gem",Vector3(.37,2.25,.07),Vector3(.46,.64,.09),"!ffc35c")
		world.part(post,"gem",UP*2.96,Vector3(.35,.51,.35),"!ffe2a1")
	npc("maraVell","villager","456a45")
	npc("wardenMael","warden","1d4568")
	npc("orrakaiSickVillager","villager","9c6450")
	npc("orrakaiWellStoresAttendant","villager","5c7246")
	npc("orrakaiWaterDistribution","priest","d9b568")
	npc("orrakaiLowerGateGuard","guard","226187")
	npc("lightwardenCaelen","priest","ab4237")
	npc("covenantHealingRite","priest","249397")
	npc("act1MarkedVillager","villager","777485")
	points.elder = Vector3(-3.6,2.4,-20.05)
	npc("elder","villager","9d774d")
	points.child = Vector3(-2.46,2.4,-19.58)
	npc("child","villager","20878a")
	actors.child.scale = Vector3.ONE*.68
	rite_light = OmniLight3D.new()
	add_child(rite_light)
	rite_light.position = points.child + UP*1.7
	rite_light.light_color = Color("ffcc63")
	rite_light.omni_range = 5
	rite_light.visible = false
	for i in config.enemies.size():
		var d = config.enemies[i]
		if d.id in config.kills: continue
		var enemy = Enemy.new()
		add_child(enemy)
		enemy.start(d,points[d.id],["hound","fighter","beast"][i])
		enemies.append(enemy)
	if config.lantern: points.oldWellBrokenLantern = Vector3(config.lantern[0],-2.84,config.lantern[1])
	for id in config.clueIds:
		var prop = world.joint(world,points[id])
		clues[id] = prop
		world.part(prop,"gem",UP*.12,Vector3(.69,.24,.49),"d9bf88" if id=="oldWellBurnedCloth" else "7b2e2c")
		if id=="oldWellBrokenLantern":
			world.part(prop,"post",UP*.36,Vector3(.42,.6,.42),"!fff7ba")
			world.part(prop,"cone",UP*.81,Vector3(.59,.36,.59),"c68a34")
	add_child(player)
	player.start(SPAWNS[config.zone],config,feedback)
	add_child(party)
	party.setup(self)
	add_child(air)
	air.setup(player)
	stage = config.stage
	targets = config.targets
	travel(config.zone)
	chapter.ready()

func npc(id,role,hue):
	var figure = Figure.new()
	add_child(figure)
	actors[id] = figure
	figure.identity = id
	figure.build(role,hue)
	figure.position = points[id]
	figure.rotation.y = PI

func travel(where):
	zone = where
	player.position = SPAWNS[zone]
	if zone=="shop" and stage=="returnToMara": player.position = Vector3(-285,.1,3.23)
	if zone=="upstairs" and stage=="returnToMara": player.position = Vector3(-258,.1,3)
	if zone in ["road","arena"] and !world.opened: world.open_gate()
	player.look_at_goal(points[guide()])
	player.pitch = -.23
	party.regroup()
	chapter.checkpoint(zone)

func feedback(message,type):
	chapter.feedback(message,type)

func guide():
	if inside: return "objective"
	var p = player.position
	var first = targets[0] if targets.size() else "maraVell"
	if zone=="upstairs": return "down" if first!="maraVell" else first
	if zone=="shop": return "up" if first=="maraVell" else "shopDoor"
	if hunt and hunt.target!="story" and !pin:
		if hunt.target=="guildBoard":
			if zone in ["road","arena"] and (absf(p.x)>6 or p.z>39): return "cart"
			if p.z>15: return "orrakaiSouthGate"
			if p.z<7.4 or p.z>9.9: return "square"
			return "guildBoard"
		if p.z<11 and absf(p.x)>4 and zone=="town": return "square"
		if p.z<12.5 and zone=="town": return "orrakaiSouthGate"
		if p.z<30 and zone=="town": return "cart"
		return hunt.target
	if pin:
		if zone in ["arena","road"]: return "pin"
		if absf(points.pin.x)<23 and points.pin.z<16: return "pin"
		if p.z<11 and absf(p.x)>6: return "square"
		if p.z<12.5: return "orrakaiSouthGate"
		return "cart"
	if stage=="complete":
		if sector or first=="trailhead":
			if p.z<11 and absf(p.x)>6 and absf(p.x)<24 and p.z> -31: return "square"
			if absf(p.x)<11 and p.z<12.5 and p.z> -31: return "orrakaiSouthGate"
			if absf(p.x)<11 and p.z>=12.5 and p.z<31.5: return "cart"
			return first
		if p.x>23 or p.z>37 or p.x< -23 or p.z< -30: return "trailhead"
	if stage=="complete" and p.z>16: return "orrakaiSouthGate"
	if first=="maraVell":
		# Cross the square first, then follow the lane south of Mael's desk.
		if p.z<6.95 and p.x<2: return "square"
		if p.x<9: return "shopLane"
		return "retort"
	if stage=="investigateOldWell":
		if p.z< -11.5 and p.x< -3: return "market"
		if p.z<12 and absf(p.x)>6: return "square"
		if p.z<12.35: return "orrakaiSouthGate"
		if p.z<31.5: return "cart"
		if p.z<44 and first!="oldWellPlagueAnimal": return "bend"
		if first=="oldWellBrokenLantern" and p.z>61 and points[first].z<61 and p.x<14: return "east"
	elif p.z>16:
		if p.z>57 and p.x>13: return "wellTrack"
		if p.z>36 and p.x>3: return "cart"
		return "orrakaiSouthGate"
	if p.z>3 and points[first].z<0 and absf(p.x)>9: return "square"
	return first

func leave_dungeon(id):
	if !land.atlas.sites.has(id): return
	var entrance = land.visit(id)
	player.position = entrance.to_global(Vector3(0,.15,-entrance.distance+3))
	zone = "road"
	party.regroup()
	record_position()

func record_position():
	var p = player.position
	if inside or zone not in ["road","arena"] or p.x< -65 or p.x>2169 or p.z< -62 or p.z>667: return
	last_position = p
	chapter.track(p.x,p.z,wrapf(player.yaw,-PI,PI))

func retire_speaker():
	if !actors.has("objective"): return
	var previous = actors.objective
	actors.erase("objective")
	var key = previous.get_meta("resident","")
	if key=="":
		previous.queue_free()
	else:
		actors[key] = previous
		points[key] = previous.position

func stream(m,exit_site):
	if sector and (!m or m.area.id!=sector.area.id):
		if inside: sector.queue_free()
		else:
			if sector.marker: sector.marker.queue_free()
			sector.marker = null
			sector.objective = ""
		sector = null
		inside = false
		retire_speaker()
		if exit_site: leave_dungeon(exit_site)
	if first_frame:
		first_frame = false
		if exit_site: leave_dungeon(exit_site)
		elif config.get("position") and zone in ["road","arena"] and (!m or !m.inside):
			var coords = config.position
			var loc = Vector2(coords[0],coords[1])
			var ground = world.grade(loc.y) if absf(loc.x)<22 and loc.y<34 else land.height(loc)
			player.position = Vector3(loc.x,ground+.6,loc.y)
			player.yaw = coords[2]
			last_position = player.position
	if !m: return
	var entering = !sector and m.inside
	if !sector:
		inside = m.inside
		if inside:
			sector = Expedition.new()
			add_child(sector)
			sector.position = Vector3(-500,0,400)
			sector.open(m.area)
			player.position = sector.position+UP*.15
			player.pitch = -.23
			party.regroup()
		else:
			sector = land.visit(m.area.id)
	if sector.objective==m.id: return
	retire_speaker()
	points.objective = sector.to_global(Vector3(m.x,0,-m.d))
	sector.show_object(m,points.objective)
	if m.foe:
		var enemy = Enemy.new()
		add_child(enemy)
		enemy.start(m.foe,points.objective,m.role)
		enemy.scale_party(party.heroes.size())
		enemies.append(enemy)
	elif m.role not in ["note","gate"] and !actors.has("objective"):
		var key = m.area.id+"/"+m.get("speaker",m.id)
		if actors.has(key):
			actors.objective = actors[key]
			points.objective = actors[key].position
			actors.erase(key)
		else:
			npc("objective",m.role,"28796c" if m.role=="villager" else "264b74")
			if !inside: actors.objective.set_meta("resident",key)
	if entering: player.look_at_goal(points.objective)

# The journal and the wilderness have independent lifetimes. A patrol must
# never own a story marker or prevent a conversation on the other side of town.
func stream_patrols(dt,outside):
	spawn_clock -= dt
	if stage!="complete" or (outside and spawn_clock>0): return
	if !outside and patrols.is_empty(): return
	spawn_clock = .6
	var now = Time.get_unix_time_from_system()*1000
	for id in config.wilds:
		var spec = config.wilds[id]
		var loc = Vector2(spec.x,spec.z)
		var dist = INF
		if outside:
			for hero in party.heroes.values():
				dist = minf(dist,loc.distance_to(Vector2(hero.position.x,hero.position.z)))
		if patrols.has(id):
			if dist>60:
				var old = patrols[id]
				enemies.erase(old)
				old.queue_free()
				patrols.erase(id)
		elif dist<40 and now>=rest_until.get(id,0):
			var enemy = Enemy.new()
			add_child(enemy)
			enemy.start(spec,Vector3(loc.x,land.height(loc)+.32,loc.y),spec.role)
			patrols[id] = enemy
			enemies.append(enemy)

func guild_encounter(dt):
	next_pack -= dt
	if !hunt or hunt.target!="quarry" or inside: return
	var wolves = hunt.key=="ash-wolves"
	var bandits = hunt.key=="roadless"
	var centre = Vector3(16,-3,33)
	if wolves: centre = Vector3(17,-3,92)
	if bandits: centre = Vector3(78,-3,49)
	points.quarry = centre
	if player.position.distance_to(centre)<22 and next_pack<=0 and !quarry.any(func(foe): return foe.data.guild==hunt.id):
		var size = 2 if hunt.plan=="bell" else 1
		for i in mini(size,(4 if hunt.key=="roadlings" else 3)-int(hunt.count)):
			var foe = Enemy.new()
			add_child(foe)
			hunt_serial += 1
			var id = hunt.id+"#"+str(hunt_serial)
			var loc = centre+Vector3(1.6*i,.15,2*i-1)
			loc.y = land.height(Vector2(loc.x,loc.z))+.16
			foe.start({"id":id,"name":hunt.name,"hp":76 if !bandits else 94,"damage":11,"attackRate":1.18,"guild":hunt.id},loc,"hound" if wolves else ("fighter" if bandits else "hollow"))
			enemies.append(foe)
			quarry.append(foe)
	for e in quarry:
		if e.data.guild==hunt.id: points.quarry = e.position

func _physics_process(dt):
	if !chapter: return
	var input = JSON.parse_string(chapter.input())
	if !input: return
	if dead:
		if input.get("retry",false):
			party.retry()
			dead = false
		return
	party.preview(input.get("preview"))
	if input.has("preview"): return
	party.sync(input.guests)
	time += dt
	stage = input.stage
	targets = input.targets
	player.configure(input.hero)
	hunt = input.get('hunt')
	world.bill.visible = hunt!=null and hunt.target=="guildClue"
	stream(input.get("field"),input.get("exit"))
	berths = input.get("berths",false)
	if berths and input.get("estate") and hall_state!=input.estate: restore_hall(input.estate)
	if input.get("sail") in PORTS and berths and !inside:
		var dest = input.sail
		player.position = points[dest]+Vector3(-.6,.35,1.5)
		player.yaw = 0
		player.face(Vector3.FORWARD)
		zone = "road"
		for hero in party.heroes.values():
			hero.locked = null
			hero.dodge = 0
			hero.leap = 0
			hero.velocity = Vector3.ZERO
			hero.channel = -1
			hero.charging = -1
		party.regroup()
		record_position()
		feedback("Moored · "+config.atlas.sites[PORTS[dest]].name,"holy")
	pin = input.get("pin")
	if pin: points.pin = Vector3(pin[0],-3,pin[1])
	var interior = zone in ["upstairs","shop"]
	if !inside and !interior: land.follow(party.heroes.values())
	stream_patrols(dt,!inside and !interior)
	guild_encounter(dt)
	air.step(dt,interior,inside)
	var target = guide()
	aim = points[target]
	var p = player.position
	if !inside and !interior and zone in ["road","arena"] and absf(p.x)>24 and target=="orrakaiSouthGate": aim = points.cart
	var can_leave = stage in ["investigateOldWell","returnOldWellEvidence","witnessHealingRite","confrontEvidence","returnToMara","complete"]
	if can_leave and !world.opened and p.distance_to(points.orrakaiSouthGate)<6: world.open_gate()
	if !inside and !interior:
		if p.z>30 and zone=="town": zone = "road"; chapter.checkpoint(zone)
		if stage!="complete" and p.z>45 and zone=="road": zone = "arena"; chapter.checkpoint(zone)
		if p.z<12 and absf(p.x)<11 and p.z> -20 and zone in ["road","arena"]: zone = "town"; chapter.checkpoint(zone)
		if pin and p.distance_to(points.pin)<4: chapter.clearPin()
		if (stage=="complete" or pin) and zone in ["road","arena"]:
			if target in ["objective","pin","trailhead"]: aim = land.steer(p,points[target])
			track_timer += dt
			if track_timer>3 and (last_position==null or p.distance_to(last_position)>2):
				track_timer = 0
				record_position()
	party.update(dt,input,target)
	if input.use and player.hp>0:
		var nearby = interaction(target)
		match nearby:
			"down","retort": travel("shop")
			"up": travel("upstairs")
			"shopDoor": travel("town")
			"orrakaiSouthGate": feedback("Hear Cardinal Callworth’s briefing first.","info")
			"": pass
			_:
				if stage=="complete": record_position()
				chapter.use(nearby)
		return
	var team = party.living()
	for enemy in enemies.duplicate():
		var id = enemy.data.id
		if enemy.hp<=0:
			if patrols.has(id):
				patrols.erase(id)
				rest_until[id] = Time.get_unix_time_from_system()*1000+180000
			if quarry.has(enemy):
				quarry.erase(enemy)
				next_pack = 1.2
			var credit = []
			for hero in party.heroes.values():
				if hero.hp>0: hero.effects.mark_death(hero,enemy,enemies)
				if hero.uid in enemy.credit and hero.position.distance_to(enemy.position)<=31.25: credit.append(hero.uid)
			chapter.defeat(id,enemy.position.x,enemy.position.z,JSON.stringify(credit),id=="oldWellLastDawnRitualist" or enemy.original_health>=140,JSON.stringify(enemy.evidence))
			if id=="oldWellLastDawnRitualist":
				points.oldWellBrokenLantern = enemy.position
				clues.oldWellBrokenLantern.position = enemy.position
			enemies.erase(enemy)
			enemy.queue_free()
			continue
		if quarry.has(enemy) or stage=="investigateOldWell" or patrols.has(id) or sector:
			var victim = party.nearest(enemy,team)
			if victim and (inside or victim.position.distance_to(enemy.position)<68): enemy.update(dt,victim,enemies)
		if !patrols.has(id) and !quarry.has(enemy): points["objective" if sector else id] = enemy.position
	if player.hp<=0 and (player.downed<=0 or party.living().is_empty()):
		dead = true
		chapter.death()
		return
	for id in actors:
		var figure = actors[id]
		var offset = figure.position-p
		var camera_axis = player.camera.global_position-p
		var behind = offset.dot(camera_axis.normalized())>.35 and offset.length()<camera_axis.length()
		figure.visible = offset.length()<38 and !(behind and offset.cross(camera_axis.normalized()).length()<1.45)
		if !figure.visible: continue
		figure.animate(dt,0)
		var d = figure.position-p
		if d.length()<4: figure.rotation.y = atan2(d.x,d.z)
	for id in clues: clues[id].visible = id in targets
	if input.rite != at_rite:
		at_rite = input.rite
		actors.wardenMael.position = Vector3(.48,2.4,-18.7) if at_rite else points.wardenMael
		actors.lightwardenCaelen.position = Vector3(-5.41,2.4,-19.57) if at_rite else points.lightwardenCaelen
	rite_light.visible = input.rite
	if input.rite:
		rite_light.light_energy = 4+sin(time*4)*2
		if p.distance_to(points.covenantHealingRite)<6: chapter.watch(dt)
	if player.position.y< -8: travel(zone)
	hud(guide())

const WORKS = ["workshop","garden","infirmary","archives","quarters","barn","shrine"]
func restore_hall(hall):
	hall_state = hall
	var centre = land.location("steamhall")
	if furnishings: furnishings.queue_free()
	furnishings = world.joint(world,centre)
	var rug = {"wine":"9e3039","teal":"135157","gold":"c28831"}.get(hall.decor.get("rug","plain"),"bda782")
	world.part(furnishings,"box",Vector3(-2,.105,1),Vector3(3,.04,5),"d8a95f")
	world.part(furnishings,"box",Vector3(-2,.132,1),Vector3(2.82,.032,4.83),rug)
	for j in 3:
		world.part(furnishings,"box",Vector3(-2,.153,-.5+1.5*j),Vector3(.54,.014,.54),"e9bc79",Vector3(0,PI/4,0))
	var corner = Vector3(4.6,0,1.2)
	match hall.decor.get("quay","plain"):
		"banner","pennant":
			world.part(furnishings,"post",corner+UP*1.75,Vector3(.14,3.5,.14),"885636")
			world.part(furnishings,"box",corner+Vector3(.72,2.8,0),Vector3(1.49,1.14,.07),"1d7281" if hall.decor.quay=="pennant" else "a43c3c")
			world.part(furnishings,"gem",corner+Vector3(.72,2.8,.05),Vector3(.63,.77,.1),"dfb968")
		"lamp":
			world.part(furnishings,"post",corner+UP,Vector3(.2,2,.2),"975c39")
			world.part(furnishings,"gem",corner+UP*2.16,Vector3(.58,.81,.58),"!ffba42")
			world.part(furnishings,"cone",corner+UP*2.65,Vector3(.74,.44,.74),"ab713c")
			var light = OmniLight3D.new()
			furnishings.add_child(light)
			light.position = corner+UP*2
			light.light_color = Color("ffaf62")
			light.omni_range = 6
		"roses":
			world.part(furnishings,"taper",corner+UP*.55,Vector3(1,1.1,1),"975540")
			for j in 14:
				world.part(furnishings,"gem",corner+Vector3(.38,1.16+.13*sin(j),0).rotated(UP,j*2.4),Vector3(.39,.4,.36),"ac1641" if j%2 else "db4269")
	for member in hall.crew:
		var idx = WORKS.find(member.job)
		var spot = centre+Vector3(-4.3,0,18-idx*6)
		points[member.id] = spot
		if !actors.has(member.id):
			npc(member.id,"priest" if member.job=="shrine" else "villager",["825333","58763a","826958","505276","527c78","905a43","8d7042"][idx])
		actors[member.id].position = spot
	for id in hall.buildings:
		if built.has(id): continue
		var idx = WORKS.find(id)
		if idx<0: continue
		var at = land.location("steamhall")+Vector3(-6,0,18-idx*6)
		var stand = world.joint(world,at)
		built[id] = stand
		points["bench-"+id] = at
		world.part(stand,"box",UP*.46,Vector3(1.4,.92,2.6),"654432")
		world.part(stand,"box",UP,Vector3(1.6,.15,2.8),"ad8854")
		for j in 3:
			var pos = Vector3(0,1.4,-.8+j*.8)
			var hue = ["60778b","67aa66","b6494e","8167b0","b3855b","b88b45","f7db93"][idx]
			world.part(stand,["post","cone","gem","box","box","taper","gem"][idx],pos,Vector3(.51,.73,.45),hue)
		var signpost = Label3D.new()
		stand.add_child(signpost)
		signpost.text = id.capitalize()
		signpost.position = UP*2.35
		signpost.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		signpost.visibility_range_end = 12

func interaction(target):
	var p = player.position
	if target in ["guildBoard","guildClue"] and p.distance_to(points[target])<2.55: return target
	if zone=="town" and p.distance_to(points.guildBoard)<1.5 and p.distance_to(points[target])>2.55: return "guildBoard"
	if zone=="town" and p.distance_to(points.exchange)<1.85 and p.distance_to(points[target])>2.55: return "exchange"
	if !inside and berths and p.distance_to(points[target])>2.55:
		for key in PORTS:
			if p.distance_to(points[key])<2.55: return key
		for member in hall_state.get("crew",[]):
			if p.distance_to(points[member.id])<2: return member.id
		for id in built:
			if p.distance_to(points["bench-"+id])<2: return "bench-"+id
	if sector and zone not in ["shop","upstairs"]:
		return "objective" if enemies.size()==patrols.size()+quarry.size() and p.distance_to(points.objective)<2.55 else ""
	for id in [target]+targets:
		if id=="trailhead" and !targets.has(id): continue
		if id in ["cart","square","bend","east","market","wellTrack","shopLane"]: continue
		if id=="orrakaiSouthGate" and world.opened: continue
		if p.distance_to(points[id])>2.55: continue
		if id in actors or id in clues or id in ["up","down","retort","shopDoor","orrakaiSouthGate","trailhead"]:
			return id
	if !world.opened and p.distance_to(points.orrakaiSouthGate)<2.7: return "orrakaiSouthGate"
	return ""

func hud(target):
	var p = player.position
	var cam = player.camera if party.screens.is_empty() else party.lens_at(0)
	var size = cam.get_viewport().get_visible_rect().size
	var v = points[target]-p
	var angle = wrapf(atan2(-v.x,-v.z)-player.yaw,-PI,PI)
	var mark = points[target]+UP*(1.0 if target in clues else 2.52)
	var at = Vector2(-1,-1) if cam.is_position_behind(mark) else cam.unproject_position(mark)/size
	var foe = {}
	for e in enemies:
		if is_instance_valid(player.locked):
			if e!=player.locked: continue
		elif !e.engaged: continue
		if !foe.is_empty() and foe.windup>0: continue
		foe = {"name":("◎ " if player.locked==e else "")+e.data.name,"hp":e.hp/e.data.hp,"windup":e.windup,"delay":e.delay}
	var place = "Orrakai"
	if zone=="upstairs": place = "Root & Retort  ·  Upstairs"
	elif zone=="shop": place = "Root & Retort"
	elif p.z>49: place = "Old Well"
	elif p.z>16: place = "Lower Road"
	elif p.z>10: place = "South Gate"
	elif p.z< -16: place = "Covenant Sanctuary"
	elif p.z< -4: place = "Market Steps"
	if inside: place = sector.area.name
	elif zone in ["road","arena"] and (p.x>24 or p.x< -11 or p.z>73 or p.z<15): place = land.place(p)
	chapter.frame(JSON.stringify({"px":p.x,"pz":p.z,"yaw":player.yaw,"tx":points[target].x,"tz":points[target].z,"inside":inside or zone in ["shop","upstairs"],"target":target,"angle":angle,"x":at.x,"y":at.y,"distance":v.length(),
		"resources":[] if inside or zone in ["shop","upstairs"] else land.nearby(p),
		"training":player.training(),"timers":player.timers(),"guests":party.status(),"revive":party.revive_target(player)!=null,"down":ceil(player.downed),
		"summons":player.companions(),"call":player.call_cd,"near":interaction(target),"place":place,"foe":foe,"hp":player.hp,"spirit":player.spirit,
		"stamina":player.stamina,"guard":player.guard}))

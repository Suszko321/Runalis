extends Node3D

const World = preload("res://world.gd")
const Expedition = preload("res://expedition.gd")
const Player = preload("res://player.gd")
const Enemy = preload("res://enemy.gd")
const Figure = preload("res://figure.gd")
const UP = Vector3.UP
const POINTS = {
	"trailhead":Vector3(3.4,-3,35),
	"bend":Vector3(6.5,-3,47), "wellTrack":Vector3(14,-3,55), "east":Vector3(16,-3,61), "square":Vector3(2,0,8),
	"market":Vector3(-1,1.2,-11), "shopLane":Vector3(10,0,8),
	"maraVell":Vector3(60,0,-1.5), "down":Vector3(64,0,3.8),
	"up":Vector3(89,0,3.8), "shopDoor":Vector3(85,0,5.4), "retort":Vector3(14,0,4.6),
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
	"upstairs":Vector3(60,.1,.46), "shop":Vector3(87,.1,2.4),
	"town":Vector3(14,.1,6.8), "road":Vector3(0,-2.4,32), "arena":Vector3(5,-2.8,45)
}
var world = World.new()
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

func _ready():
	chapter = JavaScriptBridge.get_interface("chapter")
	if !chapter: return
	config = JSON.parse_string(chapter.start())
	add_child(world)
	world.build()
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
	stage = config.stage
	targets = config.targets
	travel(config.zone)
	chapter.ready()

func npc(id,role,hue):
	var figure = Figure.new()
	add_child(figure)
	actors[id] = figure
	figure.build(role,hue)
	figure.position = points[id]
	figure.rotation.y = PI

func travel(where):
	zone = where
	player.position = SPAWNS[zone]
	if zone=="shop" and stage=="returnToMara": player.position = Vector3(85,.1,3.23)
	if zone=="upstairs" and stage=="returnToMara": player.position = Vector3(62,.1,3)
	if zone in ["road","arena"] and !world.opened: world.open_gate()
	player.look_at_goal(points[guide()])
	player.pitch = -.23
	chapter.checkpoint(zone)

func feedback(message,type):
	chapter.feedback(message,type)

func guide():
	if sector: return "objective"
	var p = player.position
	var first = targets[0] if targets.size() else "maraVell"
	if zone=="upstairs": return "down" if first!="maraVell" else first
	if zone=="shop": return "up" if first=="maraVell" else "shopDoor"
	if first=="trailhead":
		if p.z<11 and absf(p.x)>6: return "square"
		if p.z<12: return "orrakaiSouthGate"
		return first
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

func stream(m):
	if sector and (!m or m.area.id!=sector.area.id):
		sector.queue_free()
		sector = null
		if !m: travel("road")
	if !m: return
	if !sector:
		sector = Expedition.new()
		add_child(sector)
		sector.position = Vector3(0,0,400)
		sector.open(m.area)
		player.position = sector.position + UP*.15
		player.hp = 100
		player.spirit = 40
		player.pitch = -.23
	if sector.objective==m.id: return
	if "objective" in actors:
		actors.objective.queue_free()
		actors.erase("objective")
	points.objective = sector.position+Vector3(m.x,0,-m.d)
	sector.show_object(m,points.objective)
	if m.foe:
		var enemy = Enemy.new()
		add_child(enemy)
		enemy.start(m.foe,points.objective,m.role)
		enemies.append(enemy)
	elif m.role not in ["note","gate"]: npc("objective",m.role,"28796c" if m.role=="villager" else "264b74")
	player.look_at_goal(points.objective)

func _physics_process(dt):
	if !chapter: return
	if dead:
		chapter.input()
		return
	var input = JSON.parse_string(chapter.input())
	if !input: return
	time += dt
	stage = input.stage
	targets = input.targets
	player.stats = input.stats
	stream(input.get("field"))
	var target = guide()
	if input.focus: player.look_at_goal(points[target])
	var p = player.position
	var can_leave = stage in ["investigateOldWell","returnOldWellEvidence","witnessHealingRite","confrontEvidence","returnToMara","complete"]
	if can_leave and !world.opened and p.distance_to(points.orrakaiSouthGate)<6: world.open_gate()
	if p.z>30 and zone=="town": zone = "road"; chapter.checkpoint(zone)
	if !sector and p.z>45 and zone=="road": zone = "arena"; chapter.checkpoint(zone)
	if p.z<12 and zone in ["road","arena"]: zone = "town"; chapter.checkpoint(zone)
	if input.use:
		var nearby = interaction(target)
		match nearby:
			"down","retort": travel("shop")
			"up": travel("upstairs")
			"shopDoor": travel("town")
			"orrakaiSouthGate": feedback("Hear Cardinal Callworth’s briefing first.","info")
			"": pass
			_:
				player.face(points[nearby]-p)
				chapter.use(nearby)
		return
	player.update(dt,input,enemies)
	for enemy in enemies.duplicate():
		var id = enemy.data.id
		if enemy.hp<=0:
			chapter.defeat(id,enemy.position.x,enemy.position.z)
			if id=="oldWellLastDawnRitualist":
				points.oldWellBrokenLantern = enemy.position
				clues.oldWellBrokenLantern.position = enemy.position
			enemies.erase(enemy)
			enemy.queue_free()
			continue
		if stage=="investigateOldWell" or sector: enemy.update(dt,player,enemies)
		points["objective" if sector else id] = enemy.position
	if player.hp<=0:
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

func interaction(target):
	var p = player.position
	if sector:
		return "objective" if enemies.is_empty() and p.distance_to(points.objective)<2.55 else ""
	for id in [target]+targets:
		if id in ["cart","square","bend","east","market","wellTrack","shopLane"]: continue
		if id=="orrakaiSouthGate" and world.opened: continue
		if p.distance_to(points[id])>2.55: continue
		if id in actors or id in clues or id in ["up","down","retort","shopDoor","orrakaiSouthGate","trailhead"]:
			return id
	if !world.opened and p.distance_to(points.orrakaiSouthGate)<2.7: return "orrakaiSouthGate"
	return ""

func hud(target):
	var p = player.position
	var cam = player.camera
	var size = get_viewport().get_visible_rect().size
	var v = points[target]-p
	var angle = wrapf(atan2(-v.x,-v.z)-player.yaw,-PI,PI)
	var mark = points[target]+UP*(1.0 if target in clues else 2.52)
	var at = Vector2(-1,-1) if cam.is_position_behind(mark) else cam.unproject_position(mark)/size
	var foe = {}
	for e in enemies:
		if !e.engaged: continue
		if !foe.is_empty() and foe.windup>0: continue
		foe = {"name":e.data.name,"hp":e.hp/e.data.hp,"windup":e.windup,"delay":e.delay}
	var place = "Orrakai"
	if zone=="upstairs": place = "Root & Retort  ·  Upstairs"
	elif zone=="shop": place = "Root & Retort"
	elif p.z>49: place = "Old Well"
	elif p.z>16: place = "Lower Road"
	elif p.z>10: place = "South Gate"
	elif p.z< -16: place = "Covenant Sanctuary"
	elif p.z< -4: place = "Market Steps"
	if sector: place = sector.area.name
	chapter.frame(JSON.stringify({"target":target,"angle":angle,"x":at.x,"y":at.y,"distance":v.length(),
		"near":interaction(target),"place":place,"foe":foe,"hp":player.hp,"spirit":player.spirit,
		"stamina":player.stamina,"guard":player.guard,"leap":player.leap_cd,"strike":player.strike_cd}))


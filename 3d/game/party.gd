extends Node

# One physics world for all seats. Only the viewport and camera are duplicated.
const Player = preload("res://player.gd")
var host
var heroes = {}
var screens = []
var previous_size
var showcase
var draft
var model
var preview_camera

func setup(main):
	host = main
	heroes.leader = main.player

func sync(guests):
	var changed = false
	for key in heroes.keys():
		if key!="leader" and !guests.has(key):
			heroes[key].dismiss()
			heroes[key].queue_free()
			heroes.erase(key)
			changed = true
	for key in guests:
		if heroes.has(key):
			heroes[key].configure(guests[key].actor)
			continue
		var hero = Player.new()
		heroes[key] = hero
		host.add_child(hero)
		var data = guests[key].actor
		hero.start(host.player.position,data,host.feedback)
		hero.stats = data.stats
		place(hero)
		changed = true
	if changed:
		host.player.camera.make_current()
		for enemy in host.enemies: enemy.scale_party(heroes.size())
	if changed or previous_size!=get_viewport().size: layout()

func layout():
	for screen in screens: screen.queue_free()
	screens.clear()
	previous_size = get_viewport().size
	get_viewport().disable_3d = heroes.size()>1
	if heroes.size()==1: return
	var dims = Vector2i(previous_size.x/2,previous_size.y/(2 if heroes.size()>2 else 1))
	for i in heroes.size():
		var panel = SubViewportContainer.new()
		var view = SubViewport.new()
		var lens = Camera3D.new()
		add_child(panel)
		panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
		panel.position = Vector2(i%2*dims.x,floori(i/2.0)*dims.y)
		view.size = dims-Vector2i(2,2)
		panel.add_child(view)
		view.world_3d = host.get_world_3d()
		view.add_child(lens)
		lens.near = .07
		lens.far = 182
		lens.fov = 69
		screens.append(panel)

func lens_at(i):
	return screens[i].get_child(0).get_child(0)

func _process(_dt):
	if !heroes.size(): return
	if showcase: return
	for i in screens.size():
		lens_at(i).global_transform = heroes.values()[i].camera.global_transform

func preview(data):
	if !data:
		if showcase:
			showcase.queue_free()
			showcase = null
			draft = null
			host.player.camera.make_current()
			layout()
		return
	if !showcase:
		showcase = Node3D.new()
		host.add_child(showcase)
		showcase.position = Vector3(-350,0,220)
		preview_camera = Camera3D.new()
		showcase.add_child(preview_camera)
		preview_camera.make_current()
		preview_camera.fov = 38
		get_viewport().disable_3d = false
		for screen in screens: screen.hide()
		host.world.part(showcase,"tower",Vector3.DOWN*.17,Vector3(4,.32,4),"333746")
		for s in [-1,1]:
			host.world.part(showcase,"tower",Vector3(1.35*s,1.8,-.7),Vector3(.49,3.7,.49),"4a4646")
			host.world.part(showcase,"gem",Vector3(1.35*s,2.31,-.4),Vector3(.21,.54,.21),"!ffc484")
		var lamp = OmniLight3D.new()
		showcase.add_child(lamp)
		lamp.position = Vector3(-1,2,2)
		lamp.light_color = Color("ffd5bb")
		lamp.light_energy = 4
	if data!=draft:
		draft = data
		if model: model.queue_free()
		model = Player.new()
		showcase.add_child(model)
		model.start(Vector3.ZERO,data,host.feedback)
		model.model.rotation.y = PI-.3
		preview_camera.make_current()
	var size = get_viewport().size
	var portrait = size.x<size.y
	preview_camera.position = Vector3(0 if portrait else size.x*.67/size.y,2.95 if portrait else 1.14,7 if portrait else 3.9)
	model.model.animate(.016,0)

func place(hero):
	var offset = Vector3.RIGHT.rotated(Vector3.UP,host.player.yaw)
	var idx = heroes.values().find(hero)
	offset *= [-1.0,1.0,-1.0,1.6][idx]
	hero.position = host.player.position
	if !hero.test_move(hero.global_transform,offset): hero.position += offset
	hero.yaw = host.player.yaw
	hero.face(host.player.facing)
	hero.dodge = 0
	hero.leap = 0
	hero.recall()

func regroup():
	for hero in heroes.values():
		if hero!=host.player: place(hero)
	host.player.recall()

func living():
	var team = []
	for hero in heroes.values():
		if hero.hp>0:
			team.append(hero)
			for ally in hero.allies:
				if ally.hp>0: team.append(ally)
	return team

func restore(hero,life):
	hero.hp = life
	hero.safety = 1.5
	hero.revive_hits = 0
	hero.model.rotation.z = 0
	hero.model.position.y = 0
	hero.downed = 20

func retry():
	for hero in heroes.values():
		restore(hero,hero.stats.maxHp)
		hero.dismiss()
		hero.stamina = hero.stats.stamina
		hero.spirit = hero.stats.maxSpirit
		hero.call_cd = 0
		hero.recovery.clear()
		hero.queues.clear()
		hero.dash_hits.clear()
		hero.blades = 0
		hero.wings = 0
		hero.cooldown = 0
		hero.contact = 0
		hero.channel = -1
		hero.charging = -1
		hero.storm = 0
		hero.reset_effects()
		hero.locked = null
	for enemy in host.enemies:
		enemy.position = enemy.home
		enemy.hp = enemy.data.hp
		enemy.wounds.clear()
		enemy.evidence.clear()
		enemy.credit.clear()
		enemy.exposed = 0
		enemy.weakened = 0
		enemy.soaked = 0
		enemy.frost = 0
		enemy.combo.clear()
		enemy.engaged = false
		enemy.recover(.3)
		if !enemy.data.get("wild",false) and !enemy.data.has("guild"): host.points["objective" if host.sector else enemy.data.id] = enemy.position
	if host.inside:
		host.player.position = host.sector.position+Vector3.UP*.12
		host.player.look_at_goal(host.points.objective)
		regroup()
	else: host.travel(host.zone)

func nearest(enemy,team):
	if enemy.taunt>0 and is_instance_valid(enemy.taunter) and enemy.taunter in team: return enemy.taunter
	var chosen = null
	var best = INF
	for hero in team:
		if hero.hp<=0: continue
		var score = enemy.position.distance_to(hero.position)
		if score<best:
			best = score
			chosen = hero
	return chosen

func revive_target(hero):
	for fallen in heroes.values():
		if fallen.hp<=0 and fallen.downed>0 and hero.position.distance_to(fallen.position)<2.9 and hero.clear_line(fallen.position):
			return fallen
	return null

func update(dt,input,target):
	for key in heroes:
		var hero = heroes[key]
		if hero.hp<=0:
			hero.downed = maxf(0,hero.downed-dt)
			if hero.downed==0 and key!="leader" and host.player.hp>0:
				place(hero)
				restore(hero,25)
				continue
			hero.model.rotation.z = 1.35
			hero.model.position.y = .3
			continue
		var actions = input if key=="leader" else input.guests[key].input
		var fallen = revive_target(hero)
		if actions.focus:
			var goal = host.aim
			if fallen: goal = fallen.position
			elif key!="leader" and (!host.enemies.size() or hero.position.distance_to(goal)>18): goal = host.player.position
			if !fallen:
				var range_m = 10.0
				for foe in host.enemies:
					var d = hero.position.distance_to(foe.position)
					if foe.engaged and d<range_m:
						goal = foe.position
						range_m = d
			hero.look_at_goal(goal)
		if actions.use and fallen:
			actions.use = false
			if fallen.revive_wait<=0:
				fallen.revive_hits += 1
				fallen.revive_wait = .22
				host.feedback("Revive %d / 3"%fallen.revive_hits,"holy")
				if fallen.revive_hits==3:
					restore(fallen,25)
		actions.running = actions.get("running",false) and !host.inside and hero.position.x> -66
		hero.update(dt,actions,host.enemies,heroes.values())
		if key!="leader" and hero.position.y< -8: place(hero)
	for hero in heroes.values(): hero.revive_wait = maxf(0,hero.revive_wait-dt)

func status():
	var guests = []
	for key in heroes:
		if key=="leader": continue
		var hero = heroes[key]
		guests.append({"training":hero.training(),"id":key,"name":hero.title+(" ◎ "+hero.locked.data.name if is_instance_valid(hero.locked) else ""),"hp":ceil(hero.hp),"energy":ceil(hero.stamina),
			"x":hero.position.x,"z":hero.position.z,"yaw":hero.yaw,"uid":hero.uid,"spirit":ceil(hero.spirit),"down":ceil(hero.downed),"revive":revive_target(hero)!=null,
			"distance":round(hero.position.distance_to(host.player.position)),"summons":hero.companions()})
	return guests

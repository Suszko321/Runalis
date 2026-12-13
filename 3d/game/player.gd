extends "res://actor.gd"

var pitch = -.24
var yaw = 0.0
var camera = Camera3D.new()
var pivot = Node3D.new()
var arm = SpringArm3D.new()
var stamina = 100.0
var spirit = 40.0
var dodge = 0.0
var leap = 0.0
var cooldown = 0.0
var guard = false
var dash_dir
var stats
var skills
var feedback
var regen_wait = 0.0
var vocation
var tint
const Companion = preload("res://companion.gd")
var allies = []
var forms
var title
var downed = 20.0
var revive_hits = 0
var revive_wait = 0.0
var safety = 0.0
var drain_budget = 1.0
var call_cd = 0.0
const COLOURS = {"oathkeeper":"194f80","gravecaller":"7d529d","fellhunter":"a94341",
	"waverider":"2296bb","thornbinder":"4a8447","lightbringer":"cc8f28"}

const UP = Vector3.UP
var uid
var appearance_key
var fae = false
var recovery = {}
var current_skill
var blades = 0.0
var wings = 0.0
var after_hit = 0.0

func configure(data,first=false):
	var previous = stats
	stats = data.stats
	skills = data.skills
	title = data.get("name",data.classId)
	uid = data.uid
	forms = data.forms
	var key = data.appearanceKey+JSON.stringify(stats.gear)
	if !first and key==appearance_key: return
	appearance_key = key
	vocation = data.classId
	fae = data.get("subclassId")=="fae"
	tint = data.get("hue",COLOURS[vocation])
	if !first:
		var angle = model.rotation.y
		model.queue_free()
		model = Figure.new()
		add_child(model)
		model.rotation.y = angle
	model.vocation = vocation
	model.path_id = data.get("subclassId")
	model.gear = stats.gear
	model.weapon_style = stats.style
	model.style = int(data.get("style",0))
	model.coat = data.get('coat',tint)
	model.lining = data.get('lining','b57648')
	model.skin = data.get("skin","bf805b")
	model.hair = data.get("hair","352930")
	model.eyes = data.get("eyes","333346")
	if !first: model.build("hero",tint)
	if first: spawn(data.point,"hero",tint)
	model.torso.scale.x = [1.0,.84,1.2][int(data.get("frame",0))]

func timers():
	var result = []
	for a in skills: result.append(recovery.get(a.id,0) if a else 0)
	return result

func start(point, data, report):
	data.point = point
	configure(data,true)
	feedback = report
	var torch = OmniLight3D.new()
	torch.light_color = Color("ffb970")
	torch.omni_range = 6.8
	torch.light_energy = 2.1
	torch.position = Vector3(.25,2.08,.52)
	add_child(torch)
	add_child(pivot)
	pivot.add_child(arm)
	arm.add_child(camera)
	arm.collision_mask = 1
	arm.spring_length = 4.75
	arm.shape = SphereShape3D.new()
	arm.shape.radius = .25
	arm.margin = .14
	camera.fov = 61
	camera.near = .07
	camera.far = 182

func look_at_goal(target):
	var v = position-target
	yaw = atan2(v.x,v.z)
	face(-v)

func camera_step(dt,inputs):
	yaw -= inputs.lookX + dt*inputs.turn*2.55
	pitch = clampf(pitch-inputs.lookY-dt*inputs.tilt*1.65,-.94,.26)
	pivot.rotation = Vector3(pitch,yaw,0)
	var aspect = get_viewport().get_visible_rect().size.aspect()
	pivot.position = Vector3.UP*1.65 + Basis(Vector3.UP,yaw).x*minf(.84,.74*aspect)
	model.visible = arm.get_hit_length()>.96

func update(dt,inputs,enemies,party):
	camera_step(dt,inputs)
	if inputs.has("ration"):
		spirit = minf(stats.maxSpirit,spirit+inputs.ration.get("spirit",0))
		hp = minf(stats.maxHp,hp+inputs.ration.heal)
		stamina = minf(stats.stamina,stamina+inputs.ration.stamina)
	var axes = Basis(Vector3.UP,yaw)
	var forward = -axes.z
	var movement = (forward*inputs.forward+axes.x*inputs.right).limit_length()
	regen_wait = maxf(0,regen_wait-dt)
	cooldown = maxf(0,cooldown-dt)
	spirit = minf(stats.maxSpirit,spirit+dt*1.55)
	safety = maxf(0,safety-dt)
	call_cd = maxf(0,call_cd-dt)
	drain_budget = minf(1,drain_budget+dt)
	blades = maxf(0,blades-dt)
	after_hit = maxf(0,after_hit-dt)
	wings = maxf(0,wings-dt)
	if after_hit>0 and movement.length()>.2: spirit = minf(stats.maxSpirit,spirit+dt*1.2)
	for key in recovery: recovery[key] = maxf(0,recovery[key]-dt)
	if inputs.summon and forms.has("call"):
		var form = forms.call
		if form.kind=="fae":
			for i in skills.size():
				if skills[i] and skills[i].index==2: inputs[["strike","leap","third","fourth","fifth"][i]] = true
		elif !dismiss(form.kind) and call_cd<=0 and spirit>=form.cost:
			spirit -= form.cost
			call_cd = form.cd
			for i in (3 if form.kind=="thornling" else 1): conjure(form)
	for ally in allies.duplicate():
		if ally.hp<=0:
			if ally.kind=="reefGolem" and !ally.split:
				conjure(ally.spec,true)
				conjure(ally.spec,true)
			allies.erase(ally)
			ally.queue_free()
		else: ally.update(dt,enemies,party)
	guard = inputs.guard and stamina>1 and cooldown<.19 and dodge<=0 and leap<=0
	if guard:
		stamina = maxf(0,stamina-7*dt)
		regen_wait = .55
	elif regen_wait <= 0: stamina = minf(stats.stamina,stamina+dt*21)
	if dodge<=0 and leap<=0:
		if guard: face(forward)
		elif movement.length()>.05 and swing<=0: face(movement)
		if inputs.dodge and stamina>=26:
			stamina -= 26
			regen_wait = .62
			dodge = .34
			dash_dir = movement.normalized() if movement.length()>.1 else forward
			guard = false
			feedback.call("Dodge","evade")
		elif cooldown<=0 and !guard:
			var selected = null
			var commands = ["strike","leap","third","fourth","fifth"]
			for i in skills.size():
				var a = skills[i]
				if a and (inputs.get(commands[i],false) or (i==0 and fae and a.index==0 and inputs.get("channel",false))):
					selected = a
					break
			if selected and spirit>=selected.cost and recovery.get(selected.id,0)<=0:
				current_skill = selected
				face(forward)
				model.casting = true
				spirit -= selected.cost
				recovery[selected.id] = maxf(.32,selected.cd)
				feedback.call(selected.name,"holy")
				var index = int(selected.index)
				if index==0:
					if vocation=="gravecaller":
						if !dismiss("bound"): conjure(forms.bound)
					else: attack(enemies,1)
				elif index==1:
					if vocation=="gravecaller": attack(enemies,2)
					else:
						dash_dir = forward
						leap = .51 if vocation=="oathkeeper" else .36
						if vocation=="fellhunter":
							for enemy in enemies:
								var offset = enemy.position-position
								if offset.length()<12 and facing.dot(offset.normalized())>.72 and clear_line(enemy.position):
									dash_dir = offset.normalized()
									link(enemy)
									break
				elif index==2 and vocation=="thornbinder":
					dismiss()
					for i in 3:
						var form = forms.call.duplicate()
						if fae:
							form.kind = ["golem","fairy","hunter"][i]
							form.name = ["Tree Golem","Forest Fairy","Hunter Spirit"][i]
							form.health = [1.65,.55,.8][i]
							form.reach = [2.0,7.4,2.4][i]
						form.damage *= selected.scale
						conjure(form)
				elif index==2 and vocation=="oathkeeper":
					blades = 8.0
					pulse("!ffe9a2",3.4)
					attack(enemies,2)
				elif index==3 and fae:
					wings = 7
					pulse("!e09aff",4.8)
				elif selected.id in ["oathkeeperLastRite","wayfarerAid","fellhunterFieldDressing","hydromancerMendingCurrent"] or (fae and index==4):
					for friend in party:
						if friend.hp>0 and friend.position.distance_to(position)<8:
							friend.hp = minf(friend.stats.maxHp,friend.hp+23*selected.scale)
							friend.pulse("!79ffac",1.9)
					if fae: attack(enemies,2)
				elif selected.id in ["gravecallerGhostwalk","hydromancerBubbleWard"]:
					safety = 2.2*selected.scale
					pulse("!85deff",2.1)
				elif selected.id.begins_with("waveriderSummon"):
					dismiss()
					conjure(forms.call)
				else: attack(enemies,2)
			elif inputs.attack:
				model.casting = false
				face(forward)
				attack(enemies,0)
	var running = inputs.get("running",false) and !guard and swing<=0
	if running:
		for enemy in enemies:
			if position.distance_to(enemy.position)<11: running = false
	var speed = movement*(2.5 if guard or swing>.12 else (15.4 if running else 6.3)*stats.speed)
	if dodge>0:
		speed = dash_dir*10
		dodge = maxf(0,dodge-dt)
	elif leap>0:
		speed = dash_dir*(10.6 if vocation=="oathkeeper" else 17.5)
		leap = maxf(0,leap-dt)
		if leap<=0: attack(enemies,2)
	walk(speed,dt)
	model.animate(dt,speed.length(),sin(swing*PI/.33),guard,dodge/.34,leap/.51 if vocation=="oathkeeper" else 0.0)
	model.mace.scale = Vector3.ONE*(1.28 if stats.steel else 1)
	model.shield.scale = Vector3.ONE*(1.24 if stats.iron else 1)

func link(enemy,origin=Vector3.ZERO):
	if fae:
		for i in [-1,0,1]:
			var butterfly = model.joint(self,origin+Vector3.UP*1.27)
			for side in [-1,1]:
				for k in 2:
					model.part(butterfly,"gem",Vector3(side*.13,.08-.16*k,0),Vector3(.235,.286-.08*k,.054),"!e592ff" if k else "!9450f2",Vector3(0,0,-.66*side))
			var fx = create_tween()
			fx.tween_interval(.054*(i+1))
			fx.tween_property(butterfly,"position",facing*1.6+facing.cross(UP)*i*.71+UP*(1.38+.18*i),.13)
			fx.tween_property(butterfly,"position",enemy.position-position+UP,.19)
			fx.tween_callback(butterfly.queue_free)
		return
	var ray = model.beam(self,origin+Vector3.UP,enemy.position-position+Vector3.UP,.115,"!"+tint)
	var t = create_tween()
	t.tween_property(ray,"scale:x",.001,.16)
	t.tween_callback(ray.queue_free)

func companions():
	var names = []
	for ally in allies: names.append(ally.spec.name+" "+str(ceili(ally.hp)))
	return " · ".join(names)

func conjure(spec,small=false):
	var ally = Companion.new()
	get_parent().add_child(ally)
	ally.start(self,spec,allies.size(),small)
	allies.append(ally)
	pulse("!"+spec.hue,1.35)
	feedback.call(spec.name,"holy")

func dismiss(kind=""):
	var removed = false
	for ally in allies.duplicate():
		if kind=="" or ally.kind==kind:
			allies.erase(ally)
			ally.queue_free()
			removed = true
	return removed

func recall():
	for ally in allies: ally.position = position

func attack(enemies,kind):
	cooldown = stats.delay if kind==0 else (.33 if fae else .55)
	swing = .33
	var range_m = [stats.reach,3.18,3.85][kind]
	var ranged = (kind==0 and stats.reach>4) or (kind==1 and vocation in ["thornbinder","fellhunter","waverider"]) or (kind==2 and vocation=="gravecaller")
	if ranged and kind>0: range_m = 10.5 if vocation in ["fellhunter","gravecaller"] else 7.8
	var damage = stats.damage
	if kind>0:
		damage = round((stats.damage*current_skill.scale+current_skill.damage)*stats.bonus)
		if fae and kind==1: range_m = 11.25
		if current_skill.index>=2: range_m = 6.5
		if !ranged: pulse("!ffda62" if vocation=="oathkeeper" else "!"+tint,range_m)
	if blades>0: damage += 7
	if wings>0: damage += 9
	var hits = 0
	for enemy in enemies:
		var offset = enemy.position-position
		if enemy.hp<=0 or offset.length()>range_m or not clear_line(enemy.position): continue
		if kind!=2 and facing.dot(offset.normalized())<.12 and offset.length()>.8: continue
		if ranged:
			if facing.dot(offset.normalized())<.77: continue
			link(enemy)
			if fae:
				after_hit = 2.5
				enemy.slow = 1.1
				if kind==1:
					enemy.marks += 1
					if enemy.marks%3==0 and enemy.original_health<140: enemy.bound = .86
			elif vocation=="thornbinder": enemy.recover(.74)
		elif kind==2: enemy.recover(.98)
		enemy.credit[uid] = true
		enemy.hp -= damage
		enemy.flash()
		hits += 1
	if hits and kind==0: spirit = minf(stats.maxSpirit,spirit+5)
	feedback.call(("−%d" % damage) if hits else "Miss", "hit" if hits else "miss")

func receive(enemy):
	var to_enemy = enemy.position-position
	if safety>0 or dodge>0 or leap>0 or to_enemy.length()>enemy.reach+.54 or not clear_line(enemy.position) or enemy.facing.dot(-to_enemy.normalized())<.26:
		feedback.call("Evaded","evade")
		return
	var amount = maxf(1,enemy.data.damage-stats.armour)
	enemy.credit[uid] = true
	if stats.thorns: enemy.hp -= ceil(enemy.data.damage*stats.thorns/100)
	if guard and facing.dot(to_enemy.normalized())>0 and stamina>=stats.blockCost:
		stamina -= stats.blockCost
		amount = 1 if stats.iron else ceil(amount*.38)
		pulse("!8eeaff",1.13)
		feedback.call("Block  −%d" % amount,"block")
	else:
		flash()
		feedback.call("−%d HP" % amount,"hurt")
	hp = maxf(0,hp-amount)

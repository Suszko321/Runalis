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
var dash_hits = []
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
var queues = {}
var cast_order = []
var charge_id = ""

func limit(a):
	return a.charges+(0 if a.fixed or a.summon else stats.traits.get("abilityCharge_"+a.id,0))

func recovering(a):
	var q = queues.get(a.id,[])
	return recovery.get(a.id,0) if q.size()>=limit(a) or q.is_empty() else 0

func spend(a):
	cast_order.erase(a.id)
	cast_order.push_front(a.id)
	var cd = maxf(.32,a.cd/factor("abilityRechargePct_"+a.id))
	if limit(a)>1:
		if !queues.has(a.id): queues[a.id] = []
		var q = queues[a.id]
		cd = maxf(.32,a.recharge/factor("abilityRechargePct_"+a.id))
		q.append((0 if q.is_empty() else q.back())+cd)
		recovery[a.id] = q.front()
	else: recovery[a.id] = cd

func tick_charges(dt):
	for key in recovery:
		recovery[key] = maxf(0,recovery[key]-dt)
		if !queues.has(key): continue
		var q = queues[key]
		for i in q.size(): q[i] -= dt
		if q.front()<=0: q.pop_front()
		if q.is_empty(): queues.erase(key)
		else: recovery[key] = q.front()

var current_skill
var charging = -1
var held_time = 0.0
var beam_left = 0.0
var next_blade = 0.0
var blade_index = 0
var blade_form = "base"
var blade_power = 1.0
var defence = 0.0
var reclaim = 0.0
var resolve_lock = 0.0
var sin_stacks = 0
var halo
var blades = 0.0
var wings = 0.0
var locked
var buffer = 0.0
var contact = 0.0
var channel = -1
var pulse_time = 0.0
var storm = 0.0
var bloom = 0.0
var conviction = 0
var oath_time = 0.0
var after_hit = 0.0

const Techniques = preload("res://techniques.gd")
var effects = Techniques.new()

func reset_effects():
	defence = 0
	reclaim = 0
	sin_stacks = 0
	conviction = 0
	for field in effects.fields: field.ring.queue_free()
	for w in effects.wisps: w.orb.queue_free()
	cast_order.clear()
	effects.wild = 0
	effects.outfit(self)
	effects = Techniques.new()

func training():
	return {"busy":charging>=0 or channel>=0,"recovery":recovery,"sources":allies.map(func(a): return a.spec.get("source",""))}

func factor(key):
	return 1+stats.traits.get(key,0)*.01

func siphon(actual):
	var amount = minf(drain_budget,actual*(.04+stats.traits.get("gravecallerLifestealPct",0)*.01))
	hp = minf(stats.maxHp,hp+amount)
	drain_budget -= amount

func afflict(enemy,a,damage):
	match a.form:
		"hellstalker","sunscorched","sinner":
			enemy.wound(uid,a.id,damage*.08*factor("subclassDotPct"))
		"cryomancer":
			enemy.slow = 2.1
			enemy.frost += 1
			if enemy.frost%3==0 and enemy.original_health<140: enemy.bound = 1
		"bloodhound","sunken":
			enemy.exposed = 4*factor("exposedDurationPct")
		"holyknight":
			if conviction>0: safety = maxf(safety,.19)
	if a.id=="lightbringerHaloBrand": enemy.exposed = 6*factor("haloBrandDurationPct")

func configure(data,first=false):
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
	if first:
		spawn(data.point,"hero",tint)
		hp = stats.maxHp
		spirit = stats.maxSpirit
		stamina = stats.stamina
	if effects.wild>0: effects.outfit(self)
	model.torso.scale.x = [1.0,.84,1.2][int(data.get("frame",0))]

func timers():
	var result = []
	for a in skills: result.append(recovering(a) if a else 0)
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

func aim(inputs,enemies,dt):
	if !is_instance_valid(locked) or locked.hp<=0 or position.distance_to(locked.position)>18 or !clear_line(locked.position): locked = null
	if inputs.get("lock",false) or inputs.get("cycle",false):
		var pool = enemies.filter(func(e): return e.hp>0 and position.distance_to(e.position)<16 and clear_line(e.position))
		pool.sort_custom(func(a,b): return a.data.id<b.data.id)
		if locked and inputs.get("lock",false): locked = null
		elif !pool.is_empty():
			if locked: locked = pool[(pool.find(locked)+1)%pool.size()]
			else:
				for foe in pool:
					if !locked or position.distance_to(foe.position)<position.distance_to(locked.position): locked = foe
	if inputs.get("focus",false): locked = null
	if locked:
		var delta = position-locked.position
		yaw = lerp_angle(yaw,atan2(delta.x,delta.z),minf(1,dt*14))
		inputs.turn = 0
		inputs.lookX = 0

func camera_step(dt,inputs):
	yaw -= inputs.lookX + dt*inputs.turn*2.55
	pitch = clampf(pitch-inputs.lookY-dt*inputs.tilt*1.65,-.94,.26)
	pivot.rotation = Vector3(pitch,yaw,0)
	var aspect = get_viewport().get_visible_rect().size.aspect()
	pivot.position = Vector3.UP*1.65 + Basis(Vector3.UP,yaw).x*minf(.84,.74*aspect)
	model.visible = arm.get_hit_length()>.96

func update(dt,inputs,enemies,party):
	effects.update(self,dt,enemies,party)
	defence -= dt
	resolve_lock -= dt
	if reclaim>0:
		reclaim -= dt
		hp = minf(stats.maxHp,hp+dt*.02*stats.maxHp)
	aim(inputs,enemies,dt)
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
	oath_time -= dt
	if oath_time<=0: conviction = 0
	if inputs.attack: buffer = .15
	else: buffer = maxf(0,buffer-dt)
	if contact>0:
		contact -= dt
		if contact<=0: attack(enemies,0)
	if inputs.get("reading",false): buffer = 0
	var held = inputs.get("heldSkills",null)
	if effects.wild>0 and effects.rose_blade and held is Array:
		for i in skills.size():
			if skills[i] and skills[i].id=="thornbinderRosebiteBurst" and held[i]: inputs.guard = true
	if charging>=0 and (inputs.dodge or inputs.guard or inputs.get("reading",false) or !skills[charging] or skills[charging].id!=charge_id): charging = -1
	if channel>=0:
		beam_left -= dt
		var draining = current_skill.lash.perSecond*current_skill.bonus.channelEfficiency if fae else maxf(1,current_skill.drain)
		var sustain = held[channel] if held is Array else (channel==0 and inputs.get("channel",false))
		if beam_left<=0 or !sustain or inputs.guard or inputs.dodge or !skills[channel] or skills[channel].id!=current_skill.id or spirit<dt*draining:
			channel = -1
		else:
			spirit -= dt*draining
			pulse_time -= dt
			if pulse_time<=0:
				face(forward)
				effects.channel_tick(self,enemies)
				pulse_time = current_skill.channel.get("tickInterval",.34) if current_skill.channel else .34
	else: spirit = minf(stats.maxSpirit,spirit+dt*1.55)
	if storm>0:
		storm -= dt
		bloom -= dt
		if bloom<=0:
			bloom = .5
			for hero in party:
				for friend in [hero]+hero.allies:
					if friend.position.distance_to(position)<6: mend(friend,2,enemies,"thornbinderThornstorm")
			for enemy in enemies:
				if enemy.position.distance_to(position)<6 and clear_line(enemy.position):
					enemy.contribute(uid,"thornbinderThornstorm",3)
					enemy.hp -= 3
					enemy.slow = .6
			for i in 9:
				var pos = Vector3(5,.25,0).rotated(UP,i*TAU/9+storm)
				var petal = model.part(self,"gem",pos,Vector3(.24,.4,.15),"!d382ff")
				var fade = create_tween()
				fade.tween_property(petal,"position:y",.85,.46)
				fade.tween_callback(petal.queue_free)
	for fan in model.wings: fan.scale = Vector3.ONE*(1.55 if wings>0 else 1.0)
	safety = maxf(0,safety-dt)
	call_cd = maxf(0,call_cd-dt)
	drain_budget = minf(1,drain_budget+dt)
	blades = maxf(0,blades-dt)
	if halo:
		if next_blade<=.42: halo.rotation.y += dt*3.8
		halo.visible = blades>0
		next_blade -= dt
		if blades>0 and next_blade<=0:
			var victim
			for foe in enemies:
				if foe.hp>0 and position.distance_to(foe.position)<5.4 and clear_line(foe.position):
					if !victim or foe.hp<victim.hp: victim = foe
			if victim:
				next_blade = .58 if blade_form=="sinner" else .72
				var sword = halo.get_child(blade_index%halo.get_child_count())
				blade_index += 1
				var rest = sword.position
				var travel = create_tween()
				travel.tween_property(sword,"position",rest+UP*.45,.17)
				travel.tween_property(sword,"position",halo.to_local(victim.position+UP),.12)
				travel.tween_callback(blade_hit.bind(victim,enemies))
				travel.tween_property(sword,"position",rest,.22)
	after_hit = maxf(0,after_hit-dt)
	wings = maxf(0,wings-dt)
	if channel<0 and after_hit>0 and movement.length()>.2: spirit = minf(stats.maxSpirit,spirit+dt*1.2)
	tick_charges(dt)
	if inputs.summon and forms.has("call"):
		var form = forms.call
		if form.kind=="fae" or (form.get("rose",false) and skills.any(func(a): return a and a.id=="thornbinderSummonThornlings")):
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
		if guard or locked: face(forward)
		elif movement.length()>.05 and swing<=0: face(movement)
		var evade_cost = 26*(2-factor("dodgeCostReductionPct"))
		if inputs.dodge and stamina>=evade_cost and contact<=0:
			buffer = 0
			stamina -= evade_cost
			regen_wait = .62
			dodge = .34
			dash_dir = movement.normalized() if movement.length()>.1 else forward
			guard = false
			if vocation=="fellhunter": effects.reload_time = 2.75
			feedback.call("Dodge","evade")
		elif cooldown<=0 and !guard and channel<0:
			var selected = null
			var commands = ["strike","leap","third","fourth","fifth"]
			for i in skills.size():
				var a = skills[i]
				if a and (inputs.get(commands[i],false)):
					selected = a
					break
			if charging<0 and selected and selected.charge>0 and held is Array and held[skills.find(selected)] and recovering(selected)<=0:
				charge_id = selected.id
				charging = skills.find(selected)
				held_time = 0
				feedback.call("Charging "+selected.name,"info")
			if charging>=0:
				var technique = skills[charging]
				held_time += dt
				if held is Array and held[charging] and held_time<technique.charge:
					selected = null
					buffer = 0
				else:
					selected = technique.duplicate()
					selected.held = minf(1,held_time/technique.charge)
					var rose = selected.form=="petalknight" and selected.id=="thornbinderThornLash"
					selected.scale *= 1+(.8 if rose else .4)*selected.held
					if rose: selected.cost = ceil(selected.cost*(1+.3*selected.held))
					charging = -1
			if selected and selected.id=="thornbinderSummonThornlings" and allies.size():
				dismiss()
				selected = null
			if selected and get(selected.resource)>=selected.cost and recovering(selected)<=0:
				var slot = skills.find(selected)
				if slot<0:
					for i in skills.size():
						if skills[i] and skills[i].id==selected.id: slot = i
				if vocation=="waverider": selected = effects.water_cast(selected)
				current_skill = selected
				fae = selected.form=="fae"
				face(forward)
				model.casting = true
				set(selected.resource,get(selected.resource)-selected.cost)
				if selected.resource=="stamina": regen_wait = .62
				spend(selected)
				feedback.call(selected.name,"holy")
				var index = int(selected.index)
				if selected.id in ["waveriderMaelstrom","oathkeeperLitanyOfIron","gravecallerMurmuringHost"] and selected.channel:
					channel = slot
					beam_left = selected.channel.duration
					pulse_time = selected.channel.tickInterval
					effects.channel_tick(self,enemies)
				elif effects.cast(self,selected,enemies,party): pass
				elif selected.mode=="auraChannel" or selected.id=="thornbinderThornstorm" and !fae:
					channel = slot
					beam_left = 3600
					pulse_time = .34
					attack(enemies,2)
				elif selected.has("node") and selected.mode=="dash":
					dash_dir = forward
					leap = .36
				elif index==0:
					if fae or selected.drain>0:
						beam_left = 3600 if fae or selected.mode=="beam" else 3
						channel = slot
						pulse_time = .34
					if vocation=="gravecaller":
						if !dismiss("bound"):
							for i in (3 if stats.traits.has("gravecallerCommander") else 1): conjure(forms.bound)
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
					for i in (1 if forms.call.kind=="elder" else 3):
						var form = forms.call.duplicate()
						if fae:
							form.kind = ["golem","fairy","hunter"][i]
							form.name = ["Tree Golem","Forest Fairy","Hunter Spirit"][i]
							form.health = [2.9,.76,1.13][i]
							form.rate = [1.16,1.3,.81][i]
							form.armour = [36,4,10][i]
							form.damage *= [1.05,.73,2.04][i]
							form.reach = [2.0,7.4,7.0][i]
						form.damage *= selected.scale
						conjure(form)
				elif index==2 and vocation=="oathkeeper":
					blade_power = selected.scale
					blade_form = selected.form
					if blade_form=="sinner": hp = maxf(1,hp*.98)
					blades = 20.0 if blade_form=="sinner" else 8.0
					var count = 3 if blade_form=="base" else 4
					if halo and halo.get_child_count()!=count:
						halo.queue_free()
						halo = null
					if !halo:
						halo = model.joint(self,UP*1.22)
						for j in count:
							var sword = model.joint(halo,Vector3.RIGHT.rotated(UP,j*TAU/count)*1.13)
							sword.scale = Vector3.ONE*.55
							sword.rotation.x = PI/2
							model.rig.outfit(sword,"Sword")
					pulse("!ffe9a2",3.4)
				elif index==3 and fae:
					wings = selected.wings.duration
					recovery[selected.id] = wings+selected.wings.cooldown
					pulse("!e09aff",4.8)
				elif fae and index==4:
					storm = selected.storm.duration
					bloom = 0
				elif selected.id=="oathkeeperLastRite":
					var heal = 36.0
					if selected.form=="holyknight":
						heal = stats.maxHp*(.12+.04*conviction)
						conviction = 0
					if selected.form=="sinner":
						heal = stats.maxHp*(.18+sin_stacks*.01)
						reclaim = 6
					mend(self,heal*selected.scale,enemies,selected.id)
				elif selected.id in ["hydromancerMendingCurrent","hydromancerBubbleWard"]:
					for hero in party:
						for friend in [hero]+hero.allies:
							if friend.hp<=0 or friend.position.distance_to(position)>8: continue
							if selected.id=="hydromancerMendingCurrent":
								mend(friend,20*selected.scale,enemies,selected.id)
							else:
								friend.bubble = 5*factor("defenseBuffDurationPct")
								friend.absorption = round(5*selected.scale)
								friend.ward_owner = self
								friend.pulse("!85deff",1.25)
				elif selected.id in ["wayfarerAid","fellhunterFieldDressing"]:
					for friend in party:
						if friend.hp>0 and friend.position.distance_to(position)<8:
							mend(friend,(friend.stats.maxHp-friend.hp)*(.32 if vocation=="fellhunter" else .2)*selected.scale,enemies,selected.id)
							friend.pulse("!79ffac",1.9)
				elif selected.id=="gravecallerGhostwalk":
					dash_dir = forward
					leap = .38
					safety = 2.2*selected.scale
					pulse("!85deff",2.1)
				elif selected.id.begins_with("waveriderSummon"):
					dismiss()
					conjure(forms.call)
				else: attack(enemies,2)
			elif buffer>0:
				buffer = 0
				contact = {"sword":.11,"mace":.2,"bow":.27,"staff":.21,"scythe":.25}.get(stats.style,.12)
				cooldown = stats.delay
				swing = .33
				model.casting = false
				face(forward)
	var running = inputs.get("running",false) and !guard and swing<=0
	if running:
		for enemy in enemies:
			if position.distance_to(enemy.position)<11: running = false
	var speed = movement*(2.5 if guard or swing>.12 else (15.4 if running else 6.3)*stats.speed)
	if guard: speed *= factor("blockMoveSpeedPct")
	if wings>0: speed *= 1.2
	if channel>=0: speed = movement*6.3*stats.speed*(1.2 if wings>0 else 1.0)
	if channel>=0 and current_skill.channel and current_skill.has("node"): speed *= current_skill.channel.get("movementMultiplier",1)
	if dodge>0:
		speed = dash_dir*10
		dodge = maxf(0,dodge-dt)
	elif leap>0:
		speed = dash_dir*(10.6*factor("cleavingStepRangePct") if vocation=="oathkeeper" else 17.5*factor("grapplingHookRangePct"))
		leap = maxf(0,leap-dt)
		if current_skill.id=="gravecallerGhostwalk":
			for e in enemies:
				if e.hp>0 and e.position.distance_to(position)<2 and !dash_hits.has(e) and clear_line(e.position):
					dash_hits.append(e)
					e.exposed = 4
					if current_skill.form=="deathknight":
						effects.hit(self,e,current_skill.id,stats.damage*current_skill.scale)
						defence = 2
			if leap<=0: dash_hits.clear()
		elif current_skill.form=="petalknight" and current_skill.index==1:
			effects.roseguard = 3
			for e in enemies:
				if e.hp>0 and e.position.distance_to(position)<1.7 and !dash_hits.has(e) and clear_line(e.position):
					dash_hits.append(e)
					effects.hit(self,e,current_skill.id,stats.damage*current_skill.scale)
			if leap<=0:
				dash_hits.clear()
		elif leap<=0: attack(enemies,2)
	walk(speed,dt)
	model.animate(dt,speed.length(),sin(swing*PI/.33),guard,dodge/.34,leap/.51 if vocation=="oathkeeper" else 0.0)
	model.mace.scale = Vector3.ONE*(1.28 if stats.steel else 1)
	model.shield.scale = Vector3.ONE*(1.24 if stats.iron else 1)

func blade_hit(victim,enemies):
	if !is_instance_valid(victim) or hp<=0 or victim.hp<=0 or !clear_line(victim.position) or position.distance_to(victim.position)>5.9: return
	var amount = round(stats.damage*.48*blade_power)
	effects.hit(self,victim,"oathkeeperHallowedBlades",amount)
	if blade_form=="base": return
	if blade_form=="holyknight": victim.weakened = 1.5
	var splinters = 2
	victim.pulse("!c02752" if blade_form=="sinner" else "!ffee91",2)
	for foe in enemies:
		if foe==victim or foe.hp<=0 or victim.position.distance_to(foe.position)>2.5 or !victim.clear_line(foe.position): continue
		effects.hit(self,foe,"oathkeeperHallowedBlades",amount*.45)
		splinters -= 1
		if splinters==0: break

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
	if effects.flow: names.append("Flow ready" if effects.flow==3 else "Flow ×%d"%effects.flow)
	if effects.reload_time>0: names.append("Tactical Advantage")
	if effects.bulwark>3: names.append("Living Bulwark")
	if vocation=="oathkeeper" and conviction>0: names.append("Conviction ×%d"%conviction)
	if sin_stacks>0: names.append("Sin ×%d"%sin_stacks)
	if vocation=="lightbringer": names.append("Lumens %d/3"%int(effects.lumen))
	if effects.wild>0: names.append("Wildshape ×%d"%effects.wild)
	if effects.roseguard>0: names.append("Roseguard")
	for a in skills:
		if a and limit(a)>1: names.append("%s ×%d"%[a.name,limit(a)-queues.get(a.id,[]).size()])
	if effects.remaining>0: names.append("Petal Storm %ds"%ceili(effects.remaining))
	for ally in allies: names.append(ally.spec.name+" "+str(ceili(ally.hp)))
	return " · ".join(names)

func conjure(spec,small=false):
	spec = spec.duplicate()
	if !small:
		spec.health *= factor("summonHealthPct")
		spec.damage *= factor("summonDamagePct")
		spec.source = {"elder":"thornbinderSummonElderThornbeast","bound":"summonLich","lich":"gravecallerSummonLich"}.get(spec.kind,"waveriderSummonReefGolem" if vocation=="waverider" else "thornbinderSummonThornlings")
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
	if kind!=0:
		cooldown = .33 if fae else .55
		swing = .33
	var range_m = [stats.reach,3.18,3.85][kind]
	var ranged = (kind==0 and stats.reach>4) or (kind==1 and vocation in ["thornbinder","fellhunter","waverider"]) or (kind==2 and vocation=="gravecaller")
	if kind>0 and vocation in ["waverider","lightbringer"] and current_skill.index in [0,3]: ranged = true
	if kind>0 and current_skill.id in ["bloodLance","lightbringerRayOfRebuke","waveriderPressureSpear","fellhunterVaultingShot","thornbinderBriarHook"]: ranged = true
	if kind>0 and current_skill.mode in ["melee","auraChannel","dash"]: ranged = false
	if ranged and kind>0: range_m = 10.5 if vocation in ["fellhunter","gravecaller"] else 7.8
	var damage = stats.damage
	if kind>0:
		damage = round((stats.damage*current_skill.scale+current_skill.damage)*stats.bonus)
		if fae and kind==1: range_m = 11.25
		if current_skill.index>=2 and !ranged: range_m = 6.5
		if current_skill.id=="lightbringerDawncarver": damage *= factor("dawncarverDamagePct")
		if effects.dawn>0: damage *= 1.3
		if current_skill.mode=="melee" or current_skill.id in ["fellhunterPracticalStrike","hydromancerTidalCut","oathkeeperBastionBash"]: range_m = 3.45
		if current_skill.id=="oathkeeperJudgmentSmite": range_m *= factor("judgmentSmiteRadiusPct")
		if current_skill.id=="thornbinderThornLash":
			range_m *= factor("thornLashRangePct")
			damage *= factor("thornLashDamagePct")
		if current_skill.form=="petalknight" and kind==2: effects.roseguard = 3
		if current_skill.id=="bloodLance": damage *= factor("singleTargetDamagePct")
		if channel>=0 and !fae and vocation!="lightbringer": damage *= .42
		if vocation in ["gravecaller","oathkeeper","lightbringer"]: damage *= factor("necroticDamagePct" if vocation=="gravecaller" or current_skill.form=="sinner" else "holyDamagePct")
		range_m *= current_skill.bonus.range
		if !ranged: pulse("!ffda62" if vocation=="oathkeeper" else "!"+tint,range_m)
	if kind==0 and effects.wild>0:
		ranged = false
		range_m = 3.5
		damage *= 1.55 if effects.rose_blade else [0,1.95,1.4,1.25][effects.wild]
		effects.wild -= 1
		if effects.wild==0: effects.outfit(self)
	if vocation=="lightbringer" and kind==1 and channel>=0: damage = round(damage*.56)
	if wings>0: damage = round(damage*1.25)
	if kind>0 and current_skill.id=="oathkeeperDivineLeap" and current_skill.form!="base": defence = 2
	if vocation=="oathkeeper" and kind==1 and current_skill.form=="sinner":
		damage *= 1+.12*sin_stacks
		sin_stacks = 0
	elif vocation=="oathkeeper" and kind==1 and conviction>0 and current_skill.form=="base":
		damage = round(damage*(1.16+.08*(conviction-1)))
		conviction -= 1
	var hits = 0
	for enemy in enemies:
		var offset = enemy.position-position
		if enemy.hp<=0 or offset.length()>range_m or not clear_line(enemy.position): continue
		if kind!=2 and facing.dot(offset.normalized())<(-.22 if stats.style=="scythe" and !kind else .36) and offset.length()>.8: continue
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
		if effects.reload_time>0:
			damage = ceil(damage*1.2)
			effects.reload_time = 0
		if effects.riposte>0 and !ranged and hits==0:
			damage = ceil(damage*(1.25+minf(.2,factor("ripostePowerPct")-1)))
			effects.riposte -= 1
		var dealt = damage*.68 if hits and vocation=="oathkeeper" and kind==1 else damage
		if vocation=="waverider" and kind>0:
			if enemy.soaked>0: dealt *= factor("waterVulnerabilityPct")
			enemy.soaked = 2
		if enemy.exposed>0: dealt *= 1.15*factor("exposedDamagePct")
		if enemy.hp<enemy.original_health*.5: dealt *= factor("woundedDamagePct")
		if randf()*100<stats.traits.get("critChancePct",0): dealt *= 1.5
		if kind>0:
			afflict(enemy,current_skill,dealt)
			if vocation=="gravecaller": siphon(minf(dealt,enemy.hp))
			if current_skill.form=="sinner" and kind==1: siphon(minf(dealt,enemy.hp)*3)
			if current_skill.form in ["deathknight","dawnblade"] and offset.length()<3.5:
				enemy.combo[uid] = enemy.combo.get(uid,0)+1
				if enemy.combo[uid]%3==0:
					dealt *= 1.55
					enemy.pulse("!fffbc0",1.6)
		effects.mark_hit(self,enemy,kind)
		var vulnerable = enemy.exposed>0 or enemy.hp<enemy.data.hp*.35
		var weapon_hit = kind==0 and enemy.hp>0
		effects.hit(self,enemy,current_skill.id if kind>0 else "",round(dealt))
		if weapon_hit and vulnerable and enemy.hp<=0: effects.execution_kill(self)
		hits += 1
		if ranged and kind==0 or vocation=="oathkeeper" and kind==1 and hits>=(4 if current_skill.form=="sinner" else 3): break
		if kind>0 and current_skill.mode=="bolt": break
	if hits and vocation=="oathkeeper" and kind==1:
		if current_skill.form=="sinner": sin_stacks = mini(5,sin_stacks+1)
		elif current_skill.form=="holyknight":
			if resolve_lock<=0:
				conviction = mini(3,conviction+1)
				resolve_lock = .75
		else: conviction = mini(3,conviction+mini(2,hits))
		oath_time = 4.2
	if hits and kind==0: spirit = minf(stats.maxSpirit,spirit+5)
	feedback.call(("−%d" % damage) if hits else "Miss", "hit" if hits else "miss")

func receive(enemy):
	var to_enemy = enemy.position-position
	if safety>0 or dodge>0 or leap>0 or to_enemy.length()>enemy.reach+.54 or not clear_line(enemy.position) or enemy.facing.dot(-to_enemy.normalized())<.26:
		feedback.call("Evaded","evade")
		return
	var amount = maxf(1,enemy.data.damage-stats.armour)
	enemy.credit[uid] = true
	if enemy.weakened>0: amount *= .85
	if defence>0: amount *= .85
	if reclaim>0: amount *= .9
	if channel>=0 and current_skill.id=="oathkeeperLitanyOfIron" and facing.dot(to_enemy.normalized())>0:
		amount *= .45
		effects.pressure = .65
		conviction = mini(3,conviction+1)
		oath_time = 4.2
	if effects.debt>0: effects.stored += amount*.5
	if effects.remaining>0: amount *= 1-effects.petals.reduction
	if effects.roseguard>0: amount *= .82
	if effects.retaliation>0: effects.hit(self,enemy,"lightbringerPrismGuard",5)
	if stats.thorns: enemy.hp -= ceil(enemy.data.damage*stats.thorns/100)
	if guard and facing.dot(to_enemy.normalized())>0 and stamina>=stats.blockCost:
		stamina -= stats.blockCost
		if vocation=="oathkeeper":
			conviction = mini(3,conviction+1)
			oath_time = 4.2
		if vocation=="oathkeeper": effects.riposte = 2 if stats.traits.get("ripostePowerPct",0)>=10 else 1
		var blocked = amount
		if stats.traits.has("blockReflectPct"): effects.hit(self,enemy,"",blocked*stats.traits.blockReflectPct*.01)
		amount = 1 if stats.iron else ceil(amount*.38)
		if effects.wild>0 and effects.rose_blade: effects.hit(self,enemy,"thornbinderRosebiteBurst",clampf((blocked-amount)*.4,0,stats.damage*.6))
		pulse("!8eeaff",1.13)
		feedback.call("Block  −%d" % amount,"block")
	else:
		flash()
		feedback.call("−%d HP" % amount,"hurt")
	hp = maxf(0,hp-protect(amount,enemy))
	if hp>0 and vocation=="thornbinder" and effects.bulwark<=0:
		effects.bulwark = 6
		hp = minf(stats.maxHp,hp+ceil(2.06+stats.traits.get("healingPower",0)*.25))
		if !effects.rose_blade or effects.wild==0: effects.hit(self,enemy,"",ceil(3.12+stats.thorns*.18))
		pulse("!73d18a",1.4)

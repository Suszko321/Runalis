extends RefCounted
# Each seat owns its fields and its single shared Petal Storm healing reserve.
var fields = []
var wisps = []
var petals = null
var reserve = 0.0
var remaining = 0.0
var wild = 0
var rose_blade = false
var armament = 0.0
var roseguard = 0.0
var mantle = 0.0
var regen = 0.0
var weapons = []
var retaliation = 0.0
var lumen = 0.0
var dawn = 0.0
var execution = 0.0
var refunds = 0
var refund_scale = 1.0
var seeds = {}
var debt = 0.0
var stored = 0.0
var reload_time = 0.0
var bulwark = 0.0
var riposte = 0
var flow = 0
var flow_time = 0.0
var pressure = 0.0
var host_time = 0.0

func water_cast(a):
	var skill = a.duplicate()
	if flow==3:
		flow = 0
		skill.scale *= 1.3
		skill.damage *= 1.3
		skill.empowered = true
	else: flow += 1
	flow_time = 9
	return skill

func channel_tick(p,enemies):
	var a = p.current_skill
	var power = (p.stats.damage*.65*a.scale+a.damage)*p.stats.bonus
	var radius = 5.47*(1+.08*flow)*(1.2 if a.get("empowered",false) else 1.0)
	match a.id:
		"waveriderMaelstrom":
			p.pulse("!42b9e0",radius)
			for e in enemies:
				var dist = e.position.distance_to(p.position)
				if e.hp<=0 or dist>radius or !p.clear_line(e.position): continue
				if e.original_health<140 and dist>1.2: e.move_and_collide(e.position.direction_to(p.position)*.22)
				e.slow = .7
				if e.soaked>0: power_hit(p,e,a,power*p.factor("waterVulnerabilityPct"))
				else: power_hit(p,e,a,power)
				e.soaked = 2
		"oathkeeperLitanyOfIron":
			if pressure<=0: return
			p.pulse("!ffdc76",3.45)
			for e in enemies:
				if e.hp>0 and p.position.distance_to(e.position)<3.45 and p.clear_line(e.position): power_hit(p,e,a,power)
		"gravecallerMurmuringHost":
			var n = 0
			for e in enemies:
				var offset = e.position-p.position
				if e.hp<=0 or offset.length()>10.6 or offset.normalized().dot(p.facing)<.78 or !p.clear_line(e.position): continue
				p.link(e)
				power_hit(p,e,a,power*(1.3 if host_time>0 else 1.0))
				if e.hp<=0: host_time = 2
				n += 1
				if n>=3: break
		_: p.attack(enemies,2 if a.mode=="auraChannel" or a.id=="thornbinderThornstorm" else 1)

func power_hit(p,e,a,power):
	p.afflict(e,a,power)
	hit(p,e,a.id,round(power))

var marked = null
var mark = ""
var deadline = 0.0
var strikes = 0
var bind = null
var tether = 0.0

func mark_hit(p,e,kind):
	if kind>0 and p.vocation=="lightbringer":
		lumen = minf(3,lumen+p.factor("lumenGenerationPct")/3.0)
	if deadline<=0 or !is_instance_valid(marked) or marked!=e: return
	if mark=="oathkeeperMandate" and e.position.distance_to(p.position)>3.8: return
	if mark=="lightbringerOverexposure" and kind==0: return
	strikes += 1
	if strikes>=(4 if mark=="lightbringerOverexposure" else 3) and mark!="gravecallerDeathEcho":
		hit(p,e,mark,p.stats.damage*2)
		e.recover(.8)
		deadline = 0

func execution_kill(p):
	if execution<=0 or refunds>=3: return
	refunds += 1
	for id in p.cast_order:
		if id=="fellhunterExecutionWindow" or p.recovery.get(id,0)<=0: continue
		p.recovery[id] = maxf(0,p.recovery[id]-3*refund_scale)
		if p.queues.has(id):
			var q = p.queues[id]
			q.pop_front()
			if q.is_empty():
				p.queues.erase(id)
				p.recovery[id] = 0
			else: p.recovery[id] = q.front()
		p.feedback.call("Execution · recharge","holy")
		return

func mark_death(p,e,enemies):
	if seeds.has(e):
		var seed = seeds[e]
		seeds.erase(e)
		add_field(p,seed,e.position,3.6,5,9*seed.scale,"!94ba58")
		var flower = p.model.joint(fields.back().ring,Vector3.ZERO)
		flower.scale = Vector3(1.0/7.2,1.0/.3,1.0/7.2)
		for j in 7:
			var angle = j*TAU/7
			p.model.part(flower,"gem",Vector3(.35,.46,0).rotated(Vector3.UP,angle),Vector3(.43,.93,.38),"a51f46",Vector3(0,angle,-.7))
		p.model.part(flower,"gem",Vector3.UP*.55,Vector3.ONE*.54,"!ffc452")
	if deadline>0 and mark=="gravecallerDeathEcho" and e==marked:
		deadline = 0
		for other in enemies:
			if other!=e and e.position.distance_to(other.position)<4: hit(p,other,mark,p.stats.damage*1.7)
		p.mend(p,10,enemies,mark)

func outfit(p):
	for part in weapons:
		if is_instance_valid(part): part.queue_free()
	weapons.clear()
	p.model.mace.visible = wild==0
	p.model.shield.visible = wild==0
	if wild<=0: return
	for i in 2:
		var mount = p.model.joint(p.model.arms[i],Vector3.ZERO)
		mount.rotation = Vector3(-.68,.28,0) if i else Vector3(0,-.6,0)
		p.model.rig.outfit(mount,"Sword" if i else "Shield")
		p.model.part(mount,"gem",Vector3(0,-.1,0),Vector3.ONE*.25,"!f72e53")
		weapons.append(mount)

func rose(p,center,radius):
	var flower = p.model.joint(p,center-p.position)
	for i in 16:
		var angle = i*2.4
		var size = radius*(.21+.024*i)
		var leaf = p.model.part(flower,"gem",Vector3(size*.74,.62,0).rotated(Vector3.UP,angle),
			Vector3(size*1.42,1.5-i*.053,size),"!ff6581" if i<5 else ("!d11e47" if i%2 else "890c36"))
		leaf.rotation = Vector3(0,angle,.45)
	var tw = p.create_tween()
	flower.scale = Vector3.ONE*.05
	tw.tween_property(flower,"scale",Vector3.ONE,.19)
	tw.tween_property(flower,"scale:y",.01,.48)
	tw.tween_callback(flower.queue_free)

func drain(p,actual):
	if remaining<=0 or actual<=0 or p.hp<=0: return
	var budget = minf(reserve,actual*petals.drain)
	var injured = p.allies.filter(func(a): return a.hp>0 and a.hp<a.maximum and a.position.distance_to(p.position)<5.5)
	for a in injured:
		var share = minf(a.maximum-a.hp,budget*petals.summonShare/injured.size())
		a.hp += share
		reserve -= share
	var heal = minf(p.stats.maxHp-p.hp,budget*(1.0 if injured.is_empty() else 1.0-petals.summonShare))
	p.hp += heal
	reserve -= heal

func hit(p,e,id,damage):
	if e.hp<=0 or damage<=0: return
	e.contribute(p.uid,id,damage)
	drain(p,minf(e.hp,damage))
	e.hp -= damage
	e.flash()

func aim(p,enemies,reach):
	var point = p.position+p.facing*reach
	var best = .64
	for e in enemies:
		var v = e.position-p.position
		var score = p.facing.dot(v.normalized())
		if e.hp>0 and v.length()<=reach and score>best and p.clear_line(e.position):
			point = e.position
			best = score
			if e==p.locked: break
	return point

func target(p,enemies,reach):
	var point = aim(p,enemies,reach)
	for e in enemies:
		if e.hp>0 and e.position==point and p.clear_line(point): return e
	return null

func cast(p,a,enemies,party):
	var petal = a.form=="petalknight"
	var power = (p.stats.damage*a.scale+a.damage)*p.stats.bonus
	var hue = "!ee3159" if petal else "!"+p.tint
	var reach = (1+a.get("held",0)*.35)*a.bonus.range
	match a.id:
		"oathkeeperDebtOfBlood":
			debt = 5
			stored = 0
			p.pulse("!ae274c",2)
		"oathkeeperMandate","gravecallerDeathEcho","lightbringerOverexposure":
			marked = target(p,enemies,10)
			if marked:
				mark = a.id
				deadline = 8
				strikes = 0
				p.link(marked)
				marked.pulse(hue,1)
		"oathkeeperVowchain","fellhunterHuntersLine","fellhunterMarkedShot","lightbringerHaloBrand":
			var e = target(p,enemies,11)
			if e:
				e.exposed = 5*p.factor("exposedDurationPct")
				if a.id=="lightbringerHaloBrand": e.exposed *= p.factor("haloBrandDurationPct")
				if a.id in ["oathkeeperVowchain","fellhunterHuntersLine"]:
					bind = e
					tether = 4 if a.id=="fellhunterHuntersLine" else .6
				p.link(e)
				hit(p,e,a.id,power*p.factor("markedShotDamagePct"))
		"fellhunterExecutionWindow":
			execution = 6
			refunds = 0
			refund_scale = a.scale
			p.pulse(hue,2)
		"fellhunterSmokeBomb":
			p.safety = 1.8*p.factor("smokeDurationPct")
			add_field(p,a,p.position,4,4,0,"!b9b0ac")
		"fellhunterVaultingShot":
			p.attack(enemies,1)
			p.dodge = .38
			p.dash_dir = -p.facing
		"fellhunterRicochetBlade":
			var foe = target(p,enemies,10)
			var struck = []
			while foe and struck.size()<3+a.bonus.extraBounce:
				struck.append(foe)
				p.link(foe)
				hit(p,foe,a.id,power)
				var last = foe
				foe = null
				for other in enemies:
					if other.hp>0 and other not in struck and last.position.distance_to(other.position)<5 and last.clear_line(other.position):
						foe = other
						break
		"thornbinderSummonElderThornbeast":
			if !p.dismiss("elder"):
				p.dismiss()
				var beast = p.forms.elder.duplicate()
				beast.damage *= a.scale
				p.conjure(beast)
		"lightbringerFirstSunrise":
			lumen = 3
			dawn = 6
			p.pulse("!ffd070",4)
		"lightbringerHaloAegis","oathkeeperBulwarkOfLight","waveriderTideMirror":
			for friend in party:
				if friend.hp<=0 or friend.position.distance_to(p.position)>6: continue
				friend.bubble = 6*p.factor("defenseBuffDurationPct")
				friend.absorption = (6+floor(lumen)*3)*a.scale*p.factor("lightbringerShieldPct")
				friend.ward_owner = p
				friend.pulse(hue,1.5)
			lumen = 0
		"hydromancerWellspring","oathkeeperConsecratedGround":
			add_field(p,a,p.position,4,6*p.factor("consecratedGroundDurationPct"),0 if a.id=="hydromancerWellspring" else power*.2,hue)
		"lightbringerSolarVerdict","lightbringerPillarOfRevelation","thornbinderRootPrison","hydromancerDelugeCrown":
			var point = aim(p,enemies,8)
			add_field(p,a,point,3.6*p.factor("solarVerdictRadiusPct")*p.factor("aoeRadiusPct"),.66,power*(1+floor(lumen)*.35),hue,false,false,true)
			lumen = 0
		"lightbringerOrbitalHalo":
			add_field(p,a,p.position,4.3,6,power*.24,hue,true)
		"thornbinderCorpsebloom":
			if petal: add_field(p,a,aim(p,enemies,7),4.4,6,power*.28,hue)
			else:
				var foe = target(p,enemies,9)
				if foe:
					seeds[foe] = a
					foe.pulse("!91cb66",1.3)
		"fellhunterKillZone","fellhunterFlamingArrowVolley","waveriderUndertow":
			add_field(p,a,aim(p,enemies,7),4*p.factor("killZoneRadiusPct"),4,power*.29,hue)
		"thornbinderThornLash","thornbinderBriarHook":
			if !petal: return false
			var point = aim(p,enemies,3.15*reach*p.factor("thornLashRangePct"))
			var radius = 2.69*reach*p.factor("aoeRadiusPct")
			rose(p,point,radius)
			for e in enemies:
				if e.position.distance_to(point)>radius or !p.clear_line(e.position): continue
				hit(p,e,a.id,round(power*p.factor("thornLashDamagePct")))
				e.wound(p.uid,a.id,power*.07+p.stats.traits.get("verdantWoundDamage",0))
				if e.position.distance_to(p.position)<3: roseguard = 3
		"thornbinderRosebiteBurst":
			if a.form=="fae": return false
			rose_blade = petal
			armament = 7
			wild = 3
			outfit(p)
			rose(p,p.position,1.45)
		"thornbinderThornstorm":
			if !petal: return false
			petals = a.storm
			remaining = petals.duration
			reserve = p.stats.maxHp*petals.healReserve
			add_field(p,a,p.position,5.5,remaining,power*.26,hue,true)
		"thornbinderLivingBriar":
			mantle = 6
			for friend in [p]+p.allies:
				if friend.position.distance_to(p.position)<7.5:
					friend.ward = mantle
					friend.ward_owner = p
					p.mend(friend,14*a.scale,enemies,a.id)
		"lightbringerPrismGuard","oathkeeperBastionBash":
			p.bubble = 4*p.factor("defenseBuffDurationPct")
			p.absorption = 7*a.scale*p.factor("lightbringerShieldPct")
			p.ward_owner = p
			p.pulse(hue,1.6)
			if a.mode=="retaliation": retaliation = p.bubble
			if a.id=="oathkeeperBastionBash": p.attack(enemies,2)
		"gravecallerFuneralUrn","thornbinderSeedReliquary":
			var seed = a.id=="thornbinderSeedReliquary"
			if seed and a.mode=="trap":
				add_field(p,a,aim(p,enemies,7.6),2.8,8,power,hue,false,true)
				return true
			var point = aim(p,enemies,7)
			if a.form=="deathknight":
				add_field(p,a,point,4,6,power*.24,hue)
			else:
				var specter = a.form=="acolyte"
				var jar = p.model.part(p,"taper",Vector3.UP,Vector3(.46,.6,.46),"6d863a" if seed else "835796")
				var toss = p.create_tween()
				toss.tween_property(jar,"position",(point-p.position)*.5+Vector3.UP*2.6,.19)
				toss.tween_property(jar,"position",point-p.position,.19)
				toss.tween_callback(jar.queue_free)
				for i in (3 if specter else 4+int(a.bonus.extraSwarm)):
					var orb = p.model.part(p,"gem",Vector3.ZERO,Vector3(.3,.47,.3),"!b7e547" if seed else ("!bba0ff" if specter else "!92ffe3"))
					orb.visible = false
					wisps.append({"seed":seed,"id":a.id,"orb":orb,"pos":point+Vector3.UP,"origin":point,"wait":.38+i*.08,"life":4.38 if specter else 3.38,"power":power*.26,"hits":4 if specter else 3,"index":i})
		"gravecallerSummonLich":
			if !p.dismiss("lich"): p.conjure(p.forms.call)
		"fellhunterDeadfall","fellhunterBearTrap","fellhunterCaltrops","thornbinderBramblePatch","hydromancerDrowningPressure","fellhunterBombToss":
			var trap = a.id in ["fellhunterBearTrap","fellhunterDeadfall"] or a.mode=="trap"
			var bomb = a.id=="fellhunterBombToss"
			var point = aim(p,enemies,2.3 if trap else 7.0)
			if a.id=="fellhunterCaltrops": point = p.position
			add_field(p,a,point,1.65 if trap else 3.5,8 if trap else (.55 if bomb else 6*p.factor("bramblePatchDurationPct")),power*(1.45 if trap or bomb else .23)*p.factor("trapDamagePct"),hue,false,trap,bomb)
		"soulSiphon":
			if a.mode=="auraChannel": return false
			add_field(p,a,aim(p,enemies,7),3.7,5,power*.25,hue)
		_: return false
	p.cooldown = .33
	p.swing = .33
	return true

func add_field(p,a,point,radius,duration,power,hue,mobile=false,trap=false,bomb=false):
	var same = fields.filter(func(f): return f.a.id==a.id)
	if same.size()>=(3 if a.id=="thornbinderCorpsebloom" else 2):
		same.front().ring.queue_free()
		fields.erase(same.front())
	var ring = p.model.part(p,"ring",point-p.position+Vector3.UP*.14,Vector3(radius*2,.3,radius*2),hue)
	fields.append({"a":a,"pos":point,"r":radius,"life":duration,"power":power,"ring":ring,"mobile":mobile,"trap":trap,"timer":.4 if trap or bomb else 0.0,"count":0})

func update(p,dt,enemies,party):
	for key in seeds.keys():
		if !is_instance_valid(key): seeds.erase(key)
	for w in wisps.duplicate():
		w.life -= dt
		w.wait -= dt
		if w.life<=0 or w.hits<=0:
			w.orb.queue_free()
			wisps.erase(w)
			continue
		if w.wait<=0:
			w.orb.visible = true
			var targets = enemies.filter(func(e): return e.hp>0 and e.position.distance_to(w.origin)<8 and e.clear_line(w.pos-Vector3.UP))
			if !targets.is_empty():
				var e = targets[w.index%targets.size()]
				w.pos = w.pos.move_toward(e.position+Vector3.UP,dt*9)
				if w.pos.distance_to(e.position+Vector3.UP)<.32:
					hit(p,e,w.id,w.power)
					if w.seed: e.wound(p.uid,w.id,2+p.stats.traits.get("verdantWoundDamage",0))
					else: e.weakened = 1
					w.wait = .7
					w.hits -= 1
					w.pos += Vector3.RIGHT.rotated(Vector3.UP,w.index*1.57)
			else: w.pos = w.origin+Vector3.UP+Vector3.RIGHT.rotated(Vector3.UP,w.life*2+w.index*1.57)
		w.orb.position = w.pos-p.position
	armament -= dt
	if wild>0 and !rose_blade and armament<=0:
		wild = 0
		outfit(p)
	dawn -= dt
	pressure -= dt
	host_time -= dt
	bulwark -= dt
	reload_time -= dt
	flow_time -= dt
	if flow_time<=0: flow = 0
	if p.oath_time<=0: riposte = 0
	deadline -= dt
	execution -= dt
	tether -= dt
	if tether>0 and is_instance_valid(bind) and bind.hp>0 and p.clear_line(bind.position):
		bind.slow = .6
		if bind.original_health<140 and p.position.distance_to(bind.position)>2: bind.move_and_collide(bind.position.direction_to(p.position)*dt*9)
	if debt>0:
		debt -= dt
		if debt<=0:
			p.pulse("!f9475a",4)
			for e in enemies:
				if p.position.distance_to(e.position)<4 and p.clear_line(e.position): hit(p,e,"oathkeeperDebtOfBlood",stored)

	remaining = maxf(0,remaining-dt)
	roseguard -= dt
	retaliation -= dt
	mantle -= dt
	regen -= dt
	if remaining>0: reserve = minf(p.stats.maxHp*petals.healReserve,reserve+dt*p.stats.maxHp*petals.healRate)
	if mantle>0 and regen<=0:
		regen = 1
		for friend in [p]+p.allies:
			if friend.ward>0: p.mend(friend,2,enemies,"thornbinderLivingBriar")
	for f in fields.duplicate():
		f.life -= dt
		f.timer -= dt
		if f.mobile: f.pos = p.position
		f.ring.position = f.pos-p.position+Vector3.UP*.14
		if f.timer<=0:
			f.timer = .12 if f.trap else .5
			f.count += 1
			if f.a.id=="thornbinderThornstorm": rose(p,p.position,2.1)
			if f.a.id in ["hydromancerWellspring","oathkeeperConsecratedGround"]:
				for hero in party:
					if hero.hp>0 and f.pos.distance_to(hero.position)<f.r:
						p.mend(hero,2*f.a.scale,enemies,f.a.id)
						hero.stamina = minf(hero.stats.stamina,hero.stamina+3)
			for e in enemies:
				if e.hp<=0 or f.pos.distance_to(e.position)>f.r or !p.clear_line(e.position): continue
				var actual = minf(e.hp,f.power)
				if f.power>0: hit(p,e,f.a.id,round(f.power*p.factor("aoeDamagePct")))
				if f.a.id=="fellhunterFlamingArrowVolley": e.wound(p.uid,f.a.id,f.power*.35)
				if f.a.id=="waveriderUndertow" and e.original_health<140: e.move_and_collide(e.position.direction_to(f.pos)*.65)
				p.afflict(e,f.a,f.power)
				if f.a.id=="soulSiphon": p.siphon(actual)
				if f.a.id=="gravecallerFuneralUrn": e.weakened = 1
				if !f.mobile:
					e.slow = .85*p.factor("slowDurationPct")
					if (f.trap or f.a.id=="thornbinderRootPrison" or f.count%4==0) and e.original_health<140: e.bound = .85*p.factor("rootDurationPct")
				if f.trap:
					f.life = 0
					break
		if f.life<=0:
			f.ring.queue_free()
			fields.erase(f)


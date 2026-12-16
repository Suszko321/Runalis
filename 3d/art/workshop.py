"""Build the shared Runalis wardrobe. Run only in a Blender --background --factory-startup process."""
import bpy, math
from pathlib import Path
from math import sin,cos,pi
from mathutils import Vector
assert bpy.app.background
bpy.ops.wm.read_factory_settings(use_empty=True)
root=Path(__file__).resolve().parent
scene=bpy.context.scene
mats={}
for name,colour in dict(Lip="914d44",Brow="412925",Ink="221e24",Skin="b97856",Weave="475c4a",Lining="af663b",Trousers="3b3440",Boot="4f322c",Brass="bc8b46",Iron="677485",Glint="bac2c8",Night="252434",Seal="913d47",Hair="553022",Eyes="486b6d",Bone="eed7af",Briar="9862c1").items():
    m=bpy.data.materials.new(name)
    m.diffuse_color=tuple((int(colour[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
    m.metallic=.28 if name in ("Brass","Iron","Glint") else 0
    m.roughness=.72
    # The glTF exporter reads the shader input values, not the viewport swatch.
    shader=m.node_tree.nodes.get("Principled BSDF") if m.node_tree else None
    if shader:
        shader.inputs["Base Color"].default_value=m.diffuse_color
        shader.inputs["Roughness"].default_value=m.roughness
        shader.inputs["Metallic"].default_value=m.metallic
    mats[name]=m
# Author in the game's native metre coordinates. The glTF exporter restores Y-up.
def xyz(v):return (v[0],-v[2],v[1])
arm=bpy.data.armatures.new("ValleyRig")
rig=bpy.data.objects.new("ValleyRig",arm)
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
def joint(name,parent,x,y,z=0):
    b=arm.edit_bones.new(name)
    b.head=xyz((x,y,z))
    b.tail=xyz((x,y+.105,z))
    if parent:b.parent=arm.edit_bones[parent]
joint("Pelvis",None,0,0)
joint("Spine","Pelvis",0,.17)
joint("Head","Spine",0,.65)
for i in [-1,1]:
    t=str(i)
    joint("Thigh"+t,"Pelvis",i*.143,0)
    joint("Shin"+t,"Thigh"+t,i*.143,-.427)
    joint("Foot"+t,"Shin"+t,i*.143,-.8)
    joint("Arm"+t,"Spine",i*.329,.506)
    joint("Elbow"+t,"Arm"+t,i*.329,.178)
    joint("Hand"+t,"Elbow"+t,i*.329,-.114)
bpy.ops.object.mode_set(mode='OBJECT')
class Model:
    def __init__(self,label):
        self.label=label
        self.vertices=[];self.faces=[];self.weights=[];self.colours=[]
    def rings(self,rings,material,n=12,twist=0,pleat=0):
        last=None
        for k,(x,y,z,w,d,bone) in enumerate(rings):
            indices=[]
            for i in range(n):
                a=2*pi*i/n+twist
                indices.append(len(self.vertices))
                r=1+pleat*(-1)**i
                self.vertices.append(xyz((x+w*sin(a)*r,y,z+d*cos(a)*r)))
                self.weights.append(bone)
            if last is not None:
                for j in range(n):
                    self.faces.append((last[j-1],last[j],indices[j],indices[j-1]))
                    self.colours.append(material if isinstance(material,str) else material[k-1])
            last=indices
    def orb(self,x,y,z,w,h,d,mat,bone,n=10):
        self.rings([(x,y+h*sin(a),z,max(.0002,w*cos(a)),max(.0002,d*cos(a)),bone) for a in [-pi/2,-.83,-.36,.14,.62,1.06,pi/2]],mat,n)
    def finish(self,skinned=True):
        mesh=bpy.data.meshes.new(self.label)
        mesh.from_pydata(self.vertices,[],self.faces)
        mesh.update()
        for face in mesh.polygons:
            face.use_smooth=self.label in ("Wayfarer","Locks","Travelcoat","Watch","Cowl","Guild","Healer")
        obj=bpy.data.objects.new(self.label,mesh)
        scene.collection.objects.link(obj)
        palette=list(dict.fromkeys(self.colours))
        for m in palette:mesh.materials.append(mats[m])
        for p,c in zip(mesh.polygons,self.colours):p.material_index=palette.index(c)
        if skinned:
            obj.parent=rig
            group={b.name:obj.vertex_groups.new(name=b.name) for b in arm.bones}
            for idx,b in enumerate(self.weights):
                for key,amount in (b if isinstance(b,dict) else {b:1}).items():group[key].add([idx],amount,'REPLACE')
            obj.modifiers.new("Rig",'ARMATURE').object=rig
        return obj
def mix(b,c,w=.5):return {b:1-w,c:w}
skin=Model("Wayfarer")
outfit=Model("Travelcoat")
plate=Model("Cuirass")
robe=Model("Robe")
leather=Model("Greaves")
locks=Model("Locks")
S="Spine";P="Pelvis";H="Head"
skin.rings([(0,y,z,w,d,b) for y,z,w,d,b in [(-.16,0,.19,.14,P),(0,0,.235,.144,P),(.19,0,.206,.128,mix(P,S)),(.32,0,.24,.161,S),(.447,0,.297,.181,S),(.54,0,.297,.155,S),(.608,0,.158,.101,S),(.655,0,.092,.091,mix(S,H)),(.762,0,.093,.101,H)]],"Skin",16)
skin.rings([(0,y,z,w,d,H) for y,z,w,d in [(.656,-.083,.048,.076),(.692,-.066,.105,.125),(.748,-.025,.149,.165),(.794,-.012,.164,.177),(.831,0,.166,.173),(.874,-.005,.171,.186),(.95,.01,.177,.192),(1.016,.012,.166,.163),(1.068,.018,.111,.115),(1.09,.02,.001,.001)]],"Skin",18)
skin.rings([(0,.758,-.187,.024,.014,H),(0,.78,-.193,.032,.035,H),(0,.81,-.19,.022,.023,H),(0,.877,-.18,.012,.013,H)],"Skin",8)
skin.orb(0,.728,-.191,.049,.009,.009,"Lip",H)
skin.orb(0,.735,-.197,.052,.003,.004,"Ink",H)
skin.orb(0,.708,-.181,.057,.024,.016,"Skin",H)
for side in [-1,1]:
    t=str(side)
    def band(m,x,rows,mat,n=12,*extra):m.rings([(side*x,y,z,w,d,b) for y,z,w,d,b in rows],mat,n,*extra)
    skin.orb(.169*side,.824,.002,.033,.068,.047,"Skin",H)
    skin.orb(.071*side,.834,-.157,.039,.015,.014,"Bone",H)
    skin.orb(.067*side,.834,-.168,.014,.014,.006,"Eyes",H)
    skin.orb(.067*side,.834,-.174,.007,.01,.003,"Ink",H)
    skin.orb(.062*side,.84,-.177,.004,.004,.002,"Bone",H,6)
    for j in range(7):
        x=.033+j*.013
        z=-.19+.035*j/6
        skin.orb(side*x,.862+.014*sin(j*.46),z,.013,.009-.0007*j,.009,"Brow",H,6)
        skin.orb(side*x,.836+.011*sin(j*.5),z+.017,.011,.003,.005,"Ink",H,6)
    a="Arm"+t;b="Elbow"+t;c="Hand"+t
    band(skin,.329,[(-.113,0,.059,.068,c),(-.025,0,.055,.057,b),(.092,-.007,.081,.082,b),(.178,0,.076,.078,mix(a,b)),(.279,0,.092,.094,a),(.463,0,.104,.118,a),(.544,0,.099,.099,mix(a,S,.2)),(.592,0,.01,.01,a)],"Skin")
    skin.orb(.329*side,-.111,0,.055,.068,.076,"Skin",c)
    for j in range(4):
        skin.orb(.332*side,-.164,-.055+j*.036,.047,.057-.004*j,.021,"Skin",c)
        skin.orb(.3*side,-.195,-.055+j*.036,.035,.028,.02,"Skin",c)
    skin.orb(.276*side,-.106,-.063,.031,.067,.038,"Skin",c)
    band(outfit,.329,[(-.071,0,.076,.08,b),(-.053,0,.078,.081,b),(.097,0,.097,.102,b),(.126,0,.101,.106,b),(.18,0,.093,.099,mix(a,b)),(.219,0,.103,.112,a),(.376,0,.128,.132,a),(.401,0,.136,.139,a),(.524,0,.134,.151,a),(.59,0,.091,.111,mix(a,S,.25)),(.612,0,.006,.01,a)],["Brass","Boot","Lining","Weave","Weave","Weave","Lining","Weave","Weave","Weave"],12,0,.024)
    a="Thigh"+t;b="Shin"+t;c="Foot"+t
    rows=[(-.802,0,.07,.077,b),(-.631,.009,.092,.102,b),(-.526,.01,.104,.117,b),(-.429,-.009,.098,.105,mix(a,b)),(-.289,0,.111,.128,a),(-.098,0,.139,.151,a),(.061,0,.119,.127,mix(a,P,.68))]
    band(skin,.143,rows,"Skin")
    band(outfit,.143,[(y,z,w+.011,d+.011,bone) for y,z,w,d,bone in rows],"Trousers")
    band(outfit,.143,[(-.856,-.054,.106,.173,c),(-.773,-.054,.102,.173,c),(-.698,0,.108,.121,b),(-.58,0,.124,.14,b),(-.546,0,.132,.151,b),(-.507,0,.131,.151,b)],["Boot","Boot","Boot","Lining","Boot"])
    band(outfit,.143,[(-.896,-.051,.111,.186,c),(-.856,-.051,.112,.186,c),(-.819,-.062,.113,.182,c),(-.758,-.056,.104,.164,c),(-.728,-.026,.089,.11,c)],["Night","Boot","Boot","Boot"])
    band(leather,.143,[(-.784,-.004,.129,.135,b),(-.766,-.005,.135,.138,b),(-.532,0,.149,.167,b),(-.504,0,.152,.169,b)],["Brass","Iron","Glint"])
    leather.orb(side*.143,-.441,-.115,.136,.146,.068,"Iron",mix(a,b))
# A fitted travel coat with woven folds, contrast borders and a high collar.
def body(m,rows,mat):m.rings([(0,y,0,w,d,bone) for y,w,d,bone in rows],mat,20,0,.014)
body(outfit,[(-.207,.339,.223,P),(-.178,.332,.22,P),(-.156,.326,.217,P),(-.071,.293,.189,P),(.062,.246,.171,P),(.17,.237,.155,mix(P,S)),(.281,.265,.177,S),(.436,.316,.209,S),(.548,.333,.178,S),(.605,.181,.134,S),(.621,.138,.122,S),(.657,.147,.136,S)],["Boot","Lining","Weave","Weave","Weave","Weave","Weave","Weave","Weave","Lining","Lining"])
body(plate,[(.064,.266,.186,P),(.094,.286,.194,P),(.169,.271,.18,mix(P,S)),(.211,.289,.192,mix(P,S,.8)),(.302,.294,.208,S),(.326,.307,.221,S),(.443,.343,.238,S),(.54,.349,.205,S),(.588,.275,.165,S),(.639,.168,.149,S)],["Brass","Iron","Glint","Iron","Glint","Iron","Iron","Iron","Brass"])
body(robe,[(-.786,.431,.297,P),(-.736,.425,.295,P),(-.689,.408,.285,P),(-.246,.359,.24,P),(-.096,.311,.211,P),(.082,.266,.184,P)],["Brass","Lining","Weave","Weave","Boot"])
locks.orb(0,.979,.035,.217,.163,.21,"Hair",H,16)
for j in range(-5,6):
    x=.034*j
    z=-.168+abs(j)*.016
    locks.rings([(x-.04,.888+.033*cos(j*.81),z-.027,.001,.001,H),(x,.975,z-.017,.044,.063,H),(x+.032,1.046,z+.052,.06,.081,H),(x*.7,1.115,z+.139,.041,.073,H)],"Hair",8)
for side in [-1,1]:
    for j in range(6):
        x=side*(.159+.012*sin(j))
        z=-.102+.057*j
        locks.rings([(x,.74+.047*cos(j),z+.052,.004,.006,H),(x,.867,z,.044,.058,H),(x*.87,1.01,z-.045,.07,.082,H),(x*.34,1.116,z-.066,.036,.041,H)],"Hair",8)
watch=Model("Watch")
# Deep flared kettle helm and overlapping cheek lames.
body(watch,[(.849,.27,.294,H),(.878,.276,.3,H),(.906,.215,.235,H),(1.025,.199,.204,H),(1.104,.14,.16,H),(1.15,.027,.038,H)],["Brass","Iron","Night","Iron","Glint"])
for side in [-1,1]:
    watch.orb(side*.164,.763,-.059,.054,.145,.117,"Iron",H)
    watch.orb(side*.172,.717,-.154,.016,.021,.018,"Brass",H)
    for j in range(4):
        watch.orb(side*.102,.17+j*.071,-.222,.021,.021,.022,"Brass",S,6)
body(watch,[(-.371,.384,.247,P),(-.343,.378,.245,P),(.026,.291,.192,P),(.085,.261,.183,P)],["Brass","Weave","Boot"])
cowl=Model("Cowl")
body(cowl,[(.347,.406,.247,S),(.38,.393,.247,S),(.514,.377,.242,S),(.592,.288,.229,S),(.683,.188,.174,S)],["Brass","Weave","Weave","Night"])
guild=Model("Guild")
healer=Model("Healer")
for j in range(11):
    x=(j-5)*.036
    guild.orb(x,.4+.034*cos(j*.62),-.218,.026,.051,.024,"Brass",S,8)
    healer.orb(x,.227,-.21,.025,.191,.018,"Bone",S,8)
for m in [skin,outfit,plate,robe,leather,locks,watch,cowl,guild,healer]:m.finish()
# One local grip origin for every implement. The editor file lays out variants
# on the rack. Godot attaches the local meshes directly to the hand sockets.
for index,label in enumerate(["Mace","Sword","Staff","Bow","Scythe","Shield"]):
    m=Model(label)
    def rod(x,y,z,w,h,colour="Boot"):
        m.rings([(x,y-h/2,z,w,w,None),(x,y+h/2,z,w,w,None)],colour,10)
    if label in ("Staff","Scythe"):
        rod(0,.13,0,.039,1.89)
        for y in [-.805,-.711,.16,-.15,.853,.977]:rod(0,y,0,.046,.041,"Brass")
        if label=="Staff":
            m.orb(0,1.144,0,.089,.183,.089,"Briar",None)
            for i in [-1,1]:
                m.rings([(0,.906,0,.055,.055,None),(.132*i,1.089,0,.037,.052,None),(.127*i,1.239,0,.028,.036,None),(.065*i,1.364,0,.001,.001,None)],"Brass")
        else:
            m.rings([(0,.84,-.979,.001,.001,None),(0,1.024,-.641,.036,.195,None),(0,1.102,-.367,.051,.324,None),(0,1.129,-.187,.031,.274,None),(0,1.16,-.127,.001,.086,None)],["Glint","Iron","Iron","Brass"])
    elif label=="Bow":
        m.rings([(0,y,.232*y*y,.034,.038,None) for y in [i*.11 for i in range(-8,9)]],"Boot")
        rod(0,0,.178,.005,1.76,"Bone")
        for y in [-.156,.156]:rod(0,y,0,.046,.069,"Brass")
    elif label=="Shield":
        for r,x,mat in [(1,0,"Brass"),(.91,-.025,"Night"),(.81,-.048,"Weave")]:
            m.rings([(x,-.52*r,0,.024,.01,None),(x,-.274*r,0,.044,.289*r,None),(x,.296*r,0,.056,.389*r,None),(x,.413*r,0,.041,.251*r,None),(x,.483*r,0,.026,.01,None)],mat,14)
        m.orb(-.119,.066,0,.057,.155,.155,"Brass",None)
    else:
        rod(0,.167,0,.041,.768)
        m.orb(0,-.219,0,.075,.095,.075,"Brass",None)
        for y in [-.138,.148]:rod(0,y,0,.057,.044,"Brass")
        if label=="Mace":
            rod(0,.392,0,.043,.46,"Iron")
            for i in range(7):
                x=sin(2*pi*i/7);z=cos(2*pi*i/7)
                m.rings([(x*.038,.483,z*.038,.031,.031,None),(x*.105,.612,z*.105,.068,.068,None),(x*.129,.761,z*.129,.053,.053,None),(x*.041,.87,z*.041,.021,.021,None)],["Iron","Glint","Brass"],6)
            rod(0,.706,0,.071,.378,"Brass")
        else:
            m.rings([(0,.183,0,.171,.038,None),(0,.228,0,.22,.057,None),(0,.25,0,.146,.031,None)],"Brass")
            m.rings([(0,.238,0,.056,.024,None),(0,.333,0,.085,.032,None),(0,.423,0,.064,.025,None),(0,1.116,0,.042,.022,None),(0,1.313,0,.001,.001,None)],["Iron","Brass","Glint","Iron"],4)
        m.vertices=[(x,z,-y) for x,y,z in m.vertices]
    obj=m.finish(False)
    obj.location.x=1.14+index*.88
bpy.ops.export_scene.gltf(filepath=str(root.parent/'game'/'wardrobe.glb'),export_format='GLB',export_animations=False,export_yup=True,export_materials='EXPORT')
for name in ["Cuirass","Greaves","Robe","Watch","Cowl","Guild","Healer"]:
    bpy.data.objects[name].hide_set(True)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Runalis.blend'),compress=True)

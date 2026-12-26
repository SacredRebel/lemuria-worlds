"""Some building models store panels as two faces in exactly the same place, back to back or facing the same way.
A path tracer traps light between them and draws the panel black. This moves every flat panel 0.5 to 3.5 mm along its own normal,
each panel by its own amount, so no two panels share a plane."""
import bpy,bmesh
def folded(e):
    """True when the two faces on an edge lie on the same side of it, one on top of the other."""
    a,b=e.link_faces; m=(e.verts[0].co+e.verts[1].co)/2; t=(e.verts[1].co-e.verts[0].co).normalized(); s=lambda f:t.cross(f.calc_center_median()-m)
    return s(a).dot(s(b))>0
def thicken(me,scale=1.):
    if me.get('thick') or not me.polygons: return 0
    b=bmesh.new(); b.from_mesh(me); b.faces.ensure_lookup_table(); b.normal_update(); done=set(); mv={}; k=0
    sharp=[e for e in b.edges if len(e.link_faces)!=2 or any(not f.smooth for f in e.link_faces) and (e.link_faces[0].normal.dot(e.link_faces[1].normal)<.9999 or folded(e))]
    bmesh.ops.split_edges(b,edges=sharp); b.faces.ensure_lookup_table(); b.normal_update()
    for f in b.faces:
        if f.smooth or f.index in done: continue
        done.add(f.index); st=[f]; k+=1; d=(.0005+(k*.6180339887%1)*.003)*scale; n=f.normal.copy()
        while st:
            g=st.pop()
            for v in g.verts: mv[v]=n*d
            for e in g.edges:
                for h in e.link_faces:
                    if h.index not in done and not h.smooth: done.add(h.index); st.append(h)
    for v,o in mv.items(): v.co+=o
    b.to_mesh(me); b.free(); me['thick']=1; return k

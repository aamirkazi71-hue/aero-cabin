const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'}),canvas=renderer.domElement
document.body.insertBefore(canvas,document.getElementById('sky').nextSibling)
const camera=new T.OrthographicCamera(-1,1,1,-1,.1,400),eye=new T.PerspectiveCamera(75,1,.01,100),room=new T.Scene()


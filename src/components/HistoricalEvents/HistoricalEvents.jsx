import { useState } from "react";
import { createPortal } from "react-dom";
import { historicalEvents } from "./events";
import { useHistoricalEventsStore } from "./eventStore";
import { applyHistoricalEvent } from "./applyEvent";

const linkStyle = { color: "#93c5fd" };
const HistoricalEvents = () => {
  const open = useHistoricalEventsStore((s) => s.open);
  const setOpen = useHistoricalEventsStore((s) => s.setOpen);
  const [selected, setSelected] = useState(historicalEvents[0]);
  const [group, setGroup] = useState("All events");
  if (!open) return null;
  const visible = group === "All events" ? historicalEvents : historicalEvents.filter((e) => e.group === group);
  return createPortal(
    <section role="dialog" aria-label="Historical events" style={{ position:"fixed", top:70, left:"50%", transform:"translateX(-50%)", zIndex:2147483647, width:610, maxWidth:"94vw", maxHeight:"82vh", overflow:"auto", background:"#171c28", color:"#f3f4f6", border:"1px solid #3c4458", borderRadius:9, padding:16, fontSize:13, boxShadow:"0 8px 30px #000a" }}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><strong style={{fontSize:16}}>Historical events</strong><button aria-label="Close historical events" onClick={()=>setOpen(false)}>×</button></div>
      <p>Choose a documented event to set the date, Earth camera location and Observer Trace coordinates. The view shows the current Tychosium model, not a reconstruction guaranteed to match the record.</p>
      <label>Category {" "}<select aria-label="Event category" value={group} onChange={(e)=>setGroup(e.target.value)}><option>All events</option><option>2027 eclipses</option><option>2028 eclipses</option><option>2029 eclipses</option><option>2030 eclipses</option><option>Halley and comets</option><option>Eros</option></select></label>
      <div style={{display:"flex",flexWrap:"wrap",gap:12,marginTop:12}}>
        <div style={{flex:"1 1 190px",minWidth:0,maxHeight:"40vh",overflowY:"auto"}}>{visible.map((event)=><button key={event.id} onClick={()=>{setSelected(event);applyHistoricalEvent(event);}} style={{display:"block",width:"100%",textAlign:"left",padding:"8px",marginBottom:4,border:"1px solid #46516a",borderRadius:4,background:selected.id===event.id?"#254b86":"#262d3b",color:"white",cursor:"pointer"}}><strong>{event.date}</strong><br />{event.title}</button>)}</div>
        <div style={{flex:"1 1 220px",minWidth:0,lineHeight:1.45}}><strong>{selected.title}</strong><p>{selected.date} {selected.time} UT{selected.date >= "1972-01-01" ? "C" : " (approximate)"}<br />{selected.location}<br />Latitude {selected.latitude}°, longitude {selected.longitude}°</p><p>{selected.timeNote}</p><p>Sources: {selected.sources.map((source,index)=><span key={source.url}>{index>0 ? " · " : ""}<a style={linkStyle} href={source.url} target="_blank" rel="noreferrer">{source.label}</a></span>)}</p><p style={{color:"#c5cbd5"}}>The selected body is centered using this model. It may be below the horizon or not visible. Stop Phone Sky if it is controlling the camera.</p></div>
      </div>
    </section>, document.body
  );
};
export default HistoricalEvents;

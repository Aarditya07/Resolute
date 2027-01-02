import test from "node:test";
import assert from "node:assert/strict";
import { type GoalRow, type Checkin, summarize, daysInYear, localDate, dayIndex, periodStart, mergeJournalEntries, journalTimestamp } from "../src/lib/progress";
const goal:GoalRow={id:"g",user_id:"u",title:"Read",category:"Learning",frequency:"daily",target:10,unit:"books",start_date:"2026-12-30",end_date:"2027-12-31",remind_at:null};
const entry=(date:string,value=1):Checkin=>({id:date,goal_id:"g",user_id:"u",date,value});
test("daily streak crosses year; counts quantities",()=>{
 const p=summarize(goal,[entry("2026-12-30",2),entry("2026-12-31",3),entry("2027-01-01",1)],"2027-01-01");
 assert.equal(p.streak,3);assert.equal(p.done,6);assert.equal(p.todayValue,1);
});
test("streak remains yesterday until current period ends",()=>{
 assert.equal(summarize(goal,[entry("2026-12-31")],"2027-01-01").streak,1);
 assert.equal(summarize(goal,[entry("2026-12-30")],"2027-01-01").streak,0);
});
test("weekly streak counts unique weeks starting Monday",()=>{
 const g={...goal,frequency:"weekly" as const};
 assert.equal(periodStart("2027-01-03","weekly"),"2026-12-28");
 assert.equal(summarize(g,[entry("2026-12-30"),entry("2026-12-31"),entry("2027-01-04")],"2027-01-04").streak,2);
});
test("empty, future, out-of-range, over-target and ended goals",()=>{
 assert.equal(summarize(goal,[],"2027-01-01").done,0);
 assert.equal(summarize(goal,[entry("2027-01-02"),entry("2026-12-29")],"2027-01-01").done,0);
 assert.equal(summarize(goal,[entry("2027-01-01",20)],"2027-01-01").pct,100);
 assert.equal(summarize({...goal,end_date:"2027-01-01"},[entry("2027-01-01")],"2027-01-02").active,false);
});
test("calendar and user timezone",()=>{
 assert.equal(daysInYear(2028),366);assert.equal(dayIndex("2028-12-31"),365);
 assert.equal(localDate("Asia/Kolkata",new Date("2026-12-31T20:00:00Z")),"2027-01-01");
});

test("journal history merges a freshly saved note with older server data without duplicates",()=>{
 const first={id:"a",goal_id:"g",user_id:"u",date:"2027-01-01",note:"first",created_at:"2027-01-01T20:00:00Z"};
 const second={id:"b",goal_id:"g",user_id:"u",date:"2027-01-01",note:"second",created_at:"2027-01-01T21:00:00Z"};
 const third={id:"c",goal_id:"g",user_id:"u",date:"2027-01-02",note:"third",created_at:"2027-01-02T08:00:00Z"};
 assert.deepEqual(mergeJournalEntries([third],[second,first]).map(j=>j.id),["c","b","a"]);
 assert.deepEqual(mergeJournalEntries([third],[third,second,first]).map(j=>j.id),["c","b","a"]);
});
test("journal time labels use the selected timezone across midnight",()=>{
 const stamp=journalTimestamp("2027-01-01T20:00:00Z","Asia/Kolkata");
 assert.match(stamp,/2 Jan 2027/);
 assert.match(stamp,/1:30/);
});

test("historical achievements count consecutive days and exclude dates outside the goal", async()=>{
 const {bestStreak,getAchievements}=await import("../src/lib/progress");
 const g={...goal,start_date:"2027-01-01"};
 const history=Array.from({length:7},(_,i)=>entry(`2027-01-0${i+1}`));
 assert.equal(bestStreak(g,[...history,entry("2027-01-09"),entry("2027-02-01"),entry("2026-12-31")],"2027-01-10"),7);
 const awards=getAchievements([g],history,"2027-01-10");
 assert.equal(awards[0].progress,7);assert.equal(awards[1].progress,7);assert.equal(awards[3].progress,0);
 assert.equal(bestStreak(g,[...history,entry("2027-01-08",0)],"2027-01-10"),7);
});
test("weekly achievements count a week only once and daily history includes zero days",async()=>{
 const {bestStreak,activityHistory,getAchievements}=await import("../src/lib/progress");
 const g={...goal,start_date:"2027-01-01",frequency:"weekly" as const};
 const checkins=[entry("2027-01-01",3),entry("2027-01-02",2),entry("2027-01-04",5),entry("2027-01-11"),entry("2027-01-18"),entry("2027-02-01")];
 assert.equal(bestStreak(g,checkins,"2027-01-20"),4);
 const awards=getAchievements([g],checkins,"2027-01-20");
 assert.equal(awards[2].progress,4);assert.equal(awards[3].progress,1);
 const points=activityHistory(g,checkins,"2027-01-04");
 assert.deepEqual(points.map(p=>p.value),[3,2,0,5]);assert.equal(points.length,4);
 assert.deepEqual(activityHistory({...g,start_date:"2027-02-01"},checkins,"2027-01-20"),[]);
 assert.equal(activityHistory(g,checkins,"2027-12-31").length,30);
});

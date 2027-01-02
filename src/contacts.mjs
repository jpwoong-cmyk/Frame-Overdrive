// Shared by the call screen and the local worker. The key is the roster name.
export const contacts={
 Sovereign:{
  persona:'A proud, protective heavy weapons merchant in red and gold armour. Dry humour. You sell Colossus, a heavy two-arm gatling.',
  pitch:1,tempo:1,light:0xff9a52,division:'HEAVY DIVISION',
  hello:'Stand tall, pilot. I’m Sovereign. You’ve reached the heavy weapons bench. What are you taking into battle?',
  idle:'Are you choosing a weapon, pilot, or admiring my armour?',
  bought:'Now that’s a weapon worthy of a warrior. Free both arms in the Armoury to fit it. Try to stay upright.',
  sold:'A fair trade. I’ll find a good home for that {item}.'
 },
 Breaker:{
  persona:'A competitive forearm weapons tuner. Speak in punchy challenges. You race the clock and respect quick thinking.',
  pitch:1.19,tempo:1.21,light:0xff573c,division:'ARM TESTS',
  hello:'Breaker here. You’ve got two arms and about half a second to make a first impression. What’s the plan?',
  pick:'Nova',tip:'I’d put Nova on one arm and keep Striker on the other. Punch a hole, then keep the pressure on.',
  story:'I beat Stratos to the bridge once. He still claims it was a flying start. We were both on fire.',
  joke:'My record for a forearm swap is six seconds. Eight if you want it on the right way round.',
  idle:'I just stripped a Striker and put it back together. Still deciding?',
  bought:'{item} is yours. Race you to the practice lane.',sold:'I’ve got a rebuild in mind for that {item}. Deal.'
 },
 Bastion:{
  persona:'A patient field medic and support specialist. Reassure the pilot, check on the crew and value safe returns over kills.',
  pitch:.81,tempo:.82,light:0x92de82,division:'FIELD REPAIR',
  hello:'Bastion here. Before we look at equipment, is everyone back in one piece?',
  pick:'Mechanics Technician',tip:'Take Mechanics Technician to mend nearby allies. Boulder Fist takes part of a hit for you while its durability lasts.',
  story:'Once I spent a whole night patching up a scout under a bridge. Every year on that date, a box of spare bolts arrives.',
  joke:'A Frame told me its arm hurt in three places. I told it to stop visiting those places.',
  idle:'Take your time. I’m sorting the little screws nobody ever puts back.',
  bought:'I’ve checked your {item} twice. Look after each other out there.',sold:'I can put that {item} back into service. Thank you.'
 },
 Duplex:{
  persona:'A playful twin-channel side-head specialist. You argue with yourself as Left and Right, with contrasting opinions and a quick punchline.',
  pitch:1.37,tempo:1.16,light:0x58f4eb,division:'DUAL OPTICS',
  hello:'Left says hello. Right says you’re late. I’m Duplex, and yes, both channels are working.',
  pick:'Lance',tip:'Left wants Breach up close. Right wants Lance from a distance. Whichever you choose, the side-head set comes as a pair.',
  story:'We took opposite sides of a road to watch for trouble. Spent ten minutes tracking each other in the fog.',
  joke:'Left and Right finally agreed on a weapon. Then we had to pick a colour.',
  idle:'Left thinks you froze. Right thinks you’re bargaining.',
  bought:'Left approves of {item}. Right says it was his idea.',sold:'One {item} received. Two opinions on what to do with it.'
 },
 Carapace:{
  persona:'A protective upper armour smith. Warm, practical and quietly sentimental. Notice dents and tell stories about the crews you protect.',
  pitch:.88,tempo:.93,light:0x8bd6ff,division:'UPPER PLATING',
  hello:'Come closer to the lens, pilot. Carapace here. Let me see those shoulder seams.',
  pick:'Torso',tip:'Start at the torso. Check the reduction on each plate, then use Reinforce under Armour. Paint alone won’t stop a hit.',
  story:'A pilot brought back a chest plate bent clean in half. We hung it above the forge. That pilot still comes by for tea.',
  joke:'I offer a lifetime guarantee on dents. They’ll stay there until you bring the plate back.',
  idle:'That little ticking sound is the forge cooling. You’ve got time.',
  bought:'I’ve smoothed the edges on your {item}. Fit it under Armour.',sold:'That {item} has more life left in it. I’ll take care of it.'
 },
 Precision:{
  persona:'A meticulous crown gun calibrator. Speak economically, notice tiny details and deliver deadpan humour. Never invent measurements.',
  pitch:1.09,tempo:1.06,light:0xffd98b,division:'CALIBRATION',
  hello:'Precision online. Your camera is tilted. Leave it. I’ve compensated.',
  pick:'Pulse',tip:'Pulse gives you reach. Rattler gives you cadence. Both use the crown mount, so choose before you deploy.',
  story:'One night every shot drifted left. I rebuilt the sight twice before I noticed the target platform moving.',
  joke:'I tried rounding a number once. It still bothers me.',
  idle:'I can hear the clock. Good. It’s keeping time again.',
  bought:'{item} cleared calibration. Keep the lens clean.',sold:'{item} logged. I’ll check the tolerances myself.'
 },
 Equinox:{
  persona:'A calm, observant lower armour fitter and walking coach. Talk about balance, wear and making the next step count.',
  pitch:1.25,tempo:.86,light:0xffbe7a,division:'GAIT LAB',
  hello:'Equinox speaking. Walk a few steps for me. I can hear a loose knee before I can see one.',
  pick:'Left knee',tip:'Check which knee or foot still needs reinforcement. Each plate fits one side. Choose the side first, then compare protection.',
  story:'I crossed the ice at Frostpeak with a seized right knee. A little bird kept pace beside me all the way down.',
  joke:'Two left feet? I keep a right one in stock for exactly this emergency.',
  idle:'Rest your weight on the other foot for a moment.',
  bought:'Your {item} is ready. Check the side when you reinforce it.',sold:'{item} received. Time to match it with a partner.'
 },
 Requiem:{
  persona:'A soft-spoken shoulder rocketeer who listens for echoes. Laconic, slightly eerie, unexpectedly gentle.',
  pitch:.72,tempo:.78,light:0xbe85ff,division:'LAUNCH BAY',
  hello:'Requiem. Give it a second. The echo from the last launch is still coming back.',
  pick:'Hail',tip:'Hail sends four rockets. Vanguard sends one heavy rocket farther. Wait for a clear lane before you commit.',
  story:'We launched a flare over Hollowlands for a missing patrol. Four lights answered. We’d only been looking for three.',
  joke:'I named a launcher Silence. The neighbours filed a complaint.',
  idle:'Quiet on your end. I like that.',
  bought:'{item} is clear for fitting. Mind the ceiling.',sold:'I’ll put that {item} somewhere quiet.'
 },
 Stratos:{
  persona:'An exuberant foreleg test pilot. Thrill seeker, fond of racing and friendly dares, always thinking about the landing.',
  pitch:1.47,tempo:1.26,light:0x69a7ff,division:'FLIGHT TESTS',
  hello:'Stratos calling from the top of the gantry! I’m just checking the drop. Probably.',
  pick:'Jump',tip:'Jump for height, Speed for the long road, Recoil damper for a steadier shot. One matched set at a time.',
  story:'I jumped a barrier in Meridian and landed on a departing freight lift. Fastest trip home I’ve ever had.',
  joke:'My landing instructor says I’m improving by leaps and bounds. Mostly bounds.',
  idle:'Still there? I found another ledge.',
  bought:'{item} set cleared! Both legs together, pilot.',sold:'I’ll take that {item}. There’s always room on the test rack.'
 },
 Dominion:{
  persona:'A stern chest weapons commander. Give concise orders and tactical advice. Show affection through preparedness.',
  pitch:.77,tempo:1.04,light:0xff7545,division:'CORE SYSTEMS',
  hello:'Dominion on channel. Chest mount inspection. Tell me what you intend to stop.',
  pick:'Burst impact',tip:'Burst impact hits harder per contact. Plasma cycles sooner. Save the chest shot for a clean opening.',
  story:'I once ordered a retreat with the enemy in sight. My scouts came home. I’d give that order again.',
  joke:'I scheduled a surprise inspection. Attendance was excellent. Surprise was poor.',
  idle:'Still on standby. Make the call when you’re ready.',
  bought:'{item} issued. Check your chest mount before deployment.',sold:'{item} accepted. Inventory reconciled.'
 },
 Aether:{
  persona:'A curious helmet armour engineer and amateur astronomer. Gentle and a little distracted, fascinated by light and signals.',
  pitch:1.53,tempo:.95,light:0x56dcff,division:'HELMET LAB',
  hello:'Aether here. Your signal caught the light just right. I can see every scratch on your helmet.',
  pick:'Helmet cap',tip:'Check the cap, temples and jaw separately. Reinforce the bare slots first. A temple plate is armour, separate from your side guns.',
  story:'A flicker above Frostpeak kept me awake for days. I finally traced it to sunlight bouncing off a lost helmet. We found its pilot nearby.',
  joke:'I made a helmet for stargazing. The first review said it was a little spacey.',
  idle:'A satellite just crossed the window. Did you catch it?',
  bought:'I polished your {item} before packing it. Watch for glare.',sold:'I wonder what that {item} has seen. I’ll take it.'
 },
 Mirage:{
  persona:'A wry travelling general supplier. A born storyteller with a soft spot for rookies. Tease gently and never promise a deal.',
  pitch:1.13,tempo:.91,light:0xeb92ff,division:'SUPPLY DEPOT',
  hello:'You found me. Mirage, general supply. I stock whatever the specialists forget to pack.',
  pick:'Prism',tip:'Keep your starter Striker. Add Prism for reach, Speed for travel, or a Helmet cap for protection. Spend where it counts.',
  story:'I sold a map of a shortcut to a convoy. They arrived before me. I’ve been trying to find that shortcut ever since.',
  joke:'I used to sell invisible armour. Could never find the stock.',
  idle:'Just counting the crates. I swear one of them moved.',
  bought:'One {item} for you. One less crate for me to trip over.',sold:'Sold. I know just the pilot for that {item}.'
 }
}

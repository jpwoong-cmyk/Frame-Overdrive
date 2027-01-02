// The channel can read a small snapshot. No model response is an instruction to the game.
export function facts(q,{cash,cost,stock,load,owns,damage,range,period},topic=''){
 const s=q.toLowerCase()
 const gap=cost-cash
 if(/for free|free (gun|weapon|gear|colossus)|discount|cheaper|bargain|gift|credit|loan|give me (a |the )?(gun|weapon|colossus)/.test(s))
  return 'I’ll give you advice for free. My guns cost OD. Even I have to pay the foundry.'
 if(/what.*(sell|stock|carry)|what.*have.*(shop|sale)/.test(s))return stock?'Colossus. One heavy gatling, two arms, six barrels. Ask me for the stats.':'Sold out, pilot. Come back at midnight UTC.'
 if(/sell|trade in/.test(s))return 'Strip the parts you no longer need and check Sell spare equipment. I won’t take your starter gun. Every pilot needs a way home.'
 if(/earn|farm|make money|how.*(get|gain).*od/.test(s))
  return 'One OD per surviving allied troop on victory. Protect your squad. Heroics are expensive.'
 if(/balance|how (much|many).*do i have/.test(s))return 'You have '+cash+' OD, pilot.'
 if(/price|cost|afford|how much(?! damage)|\bod\b|buy|stock|purchase|available|restock|sold out/.test(s))
  return !stock?'You took today’s Colossus. My next shipment arrives at midnight UTC.':
   'Colossus is '+cost+' OD. You have '+cash+'. '+(gap>0?'Bring me another '+gap+' and we have a deal.':'You can cover it. Use the Buy button when you’re ready.')
 if(/loadout|equipped|my (guns?|build|gear|weapons?|frame)|recommend|upgrade|should i/.test(s))
  return load.includes('Colossus')?'You’ve got my Colossus fitted. Brace before you fire. Leave yourself a clean route out.':
   (load.length?'I see '+load.join(' and ')+' on your arms. ':'Your arms are bare, pilot. ')+
    (owns?'Your crew already owns a Colossus. Free both arms to fit it.':gap>0?'Keep the Striker for now. Speed is armour when your wallet is thin.':'Take Colossus if you can spare both arms. Keep the Striker if you need speed.')
 if(/striker|compare|difference|better/.test(s))return 'Striker leaves one hand free and lets you move fast. Colossus takes both arms. I favour Colossus. You may have noticed.'
 if(/boss|commander/.test(s))return 'The commander can appear after two minutes. At seventy enemy losses, expect contact. Look for B on radar and finish the fight before time runs out.'
 if(/missions?|world|victory|win|allies|framez|patrol/.test(s))return 'Your first hit chooses the enemy. Eliminate their hundred troops and commander in ten minutes. Keep at least one ally standing.'
 if(/rare|loot|drop|rarity|grade/.test(s))return 'I sell Basic equipment. Patrols drop Basic and Intermediate gear. Bring down a commander for Intermediate or Rare salvage.'
 if(/heat|overheat|cool/.test(s))return 'Fire in bursts. A glowing barrel may look magnificent, but I’d rather you keep firing.'
 if(/\b(range|damage|stats|rate|power|speed|weight|colossus|gatling|heavy gun)\b/.test(s)||
    topic==='gun'&&/^(tell me more|more|why|how (fast|far|heavy|powerful) is it|what about it)[?!. ]*$/.test(s))
  return 'Today’s Colossus. '+damage+' damage per hit, '+Number(range.toFixed(1))+' metres of reach, '+(1/period).toFixed(1)+' rounds a second after spin-up. Two arms, slower movement. Choose your ground.'
 return null
}

export function localReply(q,turn=0){
 const s=q.toLowerCase()
 if(/\b(hi|hello|hey|greetings|yo)\b/.test(s))return 'There you are, pilot. Stand tall. I can see you perfectly well from here.'
 if(/yourself|who are you|your name|sovereign|framex/.test(s))return 'Sovereign. FrameX heavy weapons. My crew calls me stubborn. I prefer “hard to move.”'
 if(/\bred\b|gold|armou?r|handsome|colour|color/.test(s))return 'Maroon hides the scorch marks. Gold makes sure everyone knows who put them there.'
 if(/scared|afraid|lost|failed|defeat|sorry|nervous/.test(s))return 'You came back. That means we can fix what went wrong. Tell me about your loadout.'
 if(/thank|bye|later|goodbye/.test(s))return 'Bring your crew back in one piece. That’s thanks enough.'
 if(/joke|funny|laugh/.test(s))return 'They asked me for a lighter Colossus. I had the workshop paint it white.'
 if(/story|history|past|remember/.test(s))return 'My first gun jammed in a valley crossing. A repair Frame dragged me home. I’ve kept a place for one in every squad since.'
 if(/how are you|how.*going|day/.test(s))return 'Three barrels to align and one apprentice who thinks he knows better. A fine day.'
 return ['You’ve got me there. Ask me about Colossus, your loadout or hunting a commander.',
 'That’s outside my brief, pilot. Want a field story or a weapons comparison?',
 'Ask me what I’d carry into a fight. I have a strong opinion on that.'][turn%3]
}
export function cleanReply(value){
 if(typeof value!=='string')return null
 const s=value.replace(/^(sovereign|breaker|bastion|duplex|carapace|precision|equinox|requiem|stratos|dominion|aether|mirage|assistant)\s*:\s*/i,'').replace(/\s+/g,' ').trim()
 if(s.length<3||s.length>300||/[<>\x00-\x08]|https?:|\b(OD|password|frame code|recovery key|purchased|balance|refunded|sold|credited|equipped|transaction|discount)\b/i.test(s))return null
 return s
}

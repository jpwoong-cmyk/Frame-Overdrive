// A temperament modifies the existing hobby, independently of combat stats.
export const moods=[
 {name:'Happy',likes:{dance:3,watch:2},social:2,range:32,order:'cover',note:'Dances with friends and stays close to cover the squad.'},
 {name:'Loofy',likes:{dance:2,train:2},social:1.6,range:40,order:'scout',note:'Wanders between dance and drills. Scouts wide on patrol.'},
 {name:'Grumpy',likes:{slack:3,inspect:2},social:.4,range:16,order:'hold',note:'Likes a quiet sofa and holds a tight perimeter.'},
 {name:'Bold',likes:{train:4},social:1,range:54,order:'reinforce',note:'Practises often and closes on hostiles quickly.'},
 {name:'Curious',likes:{study:3,inspect:3},social:.9,range:38,order:'scout',note:'Studies gear and scouts beyond the formation.'},
 {name:'Caring',likes:{read:2,watch:3},social:2.4,range:45,order:'cover',note:'Seeks company and moves to cover damaged allies.'}
]
export const moodOf=a=>moods[a.mood??((a.id*5+2*(a.role??a.id))%moods.length)]

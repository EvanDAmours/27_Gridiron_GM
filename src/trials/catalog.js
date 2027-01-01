export const catalog={
'48A':['Before the snap & after the whistle','Watch the six pre-snap cues and seven reactions. Check the hand contact as the lineman helps the back up.',[
['mike','Identify the Mike','QB LB',1.25],['change','Change protection','OL OL',1.12],['check','Check with official','WR',1.15],['gloves','Tighten gloves','DB',1],['direct','Direct coverage','LB DB',1.25],['bounce','On the toes','WR DB',1.1],['help','Help the back up','OL RB',1.48],['bump','Big catch congratulations','WR WR',1.22],['incomplete','Signal incomplete','DB',1.12],['drop','React to a drop','QB',1.2],['clock','Check scoreboard','WR',1.32],['words','Exchange words','WR DB',1.3],['tired','Hands on knees','RB',1.4]]],
'48B':['Equipment & gloves','Switch between the original and updated finishes. Try the front view for the visor and chain.',[
['shell','Helmet highlight','WR',2],['chain','Visor & chain','WR',2],['grip','Glove and ball grip','RB',1.4],['open','Open glove','DB',1.5]]],
'49':['Run blocking','Watch the second blocker release to the linebacker and the defenders fight to stay in their gaps.',[
['double','Double team and climb','OL DL OL LB',1.9],['pull','Pull and lead','OL LB',1.5],['reach','Reach the edge','OL DL',1.4],['pancake','Finish a knockdown','OL DL',1.5],['shed','Shed and fill','OL DL',1.4],['stalk','Receiver stalk block','WR DB',1.6],['lead','Lead through the hole','TE LB',1.5]]],
'50':['Releases & coverage','Compare the release against the defender’s first step and watch for the hip turn.',[
['split','Split release'],['hesitate','Hesitation release'],['swipe','Swipe through press'],['dip','Dip the shoulder'],['doublemove','Sell the double move'],['jam','Jam and recover'],['hips','Open the hips'],['trail','Fight for leverage'],['under','Undercut the route']].map(([n,l])=>[n,l,'WR DB',1.45])],
'52':['Quarterback movement','Short pocket steps, alternating foot plants and a settled base before release.',[
['climb','Climb the pocket'],['shuffle','Slide and reset'],['hitch','Hitch and throw'],['pump','Pump fake'],['scan','Look off safety'],['pressure','Back-foot throw'],['cross','Across the body'],['protect','Cover before contact'],['deep','Step into deep ball']].map(([n,l])=>[n,l,'QB',['climb','shuffle'].includes(n)?1.65:['scan','pump','protect'].includes(n)?1.35:1.45])],
'53':['Ball-carrier moves','Check the plant, the ball position and the first two steps out of the move.',[
['lean','Lean into a turn'],['dead','Dead leg'],['stutter','Stutter and go'],['jumpcut','Jump cut'],['lower','Lower the shoulder'],['switch','Outside hand transfer'],['arm','Stiff arm'],['skinny','Squeeze through'],['pylon','Extend to pylon'],['forward','Fall forward']].map(([n,l])=>[n,l,n==='arm'?'RB DB':'RB',1.1])]
}

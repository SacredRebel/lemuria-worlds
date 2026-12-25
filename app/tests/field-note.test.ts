import {expect,it} from 'vitest';
import {noteTopics} from '../src/worlds/living-earth/interact';
import {QUESTS} from '../src/worlds/living-earth/tale/quests';
it('a field note moves the library quest on, whatever the slope',()=>{
 const step=QUESTS.find(q=>q.id==='everyone-a-library')!.steps.find(s=>s.id==='note')!;
 for(const slope of[0,.11,.12,.21,.35,.36,2])for(const channel of[2,400]){const topics=noteTopics(slope,channel);expect(topics.length).toBeGreaterThan(0);for(const topic of topics)expect(step.on!({kind:'note',topic} as never)).toBe('noted')}
});

"""Build the two offline audio sprites from a local witch checkout.
Run python tools/import-sounds.py [path/to/witch] with NumPy, SciPy and FFmpeg.
Only the generated banks and index are needed to build or play the game.
"""
import json
import math
from pathlib import Path
import subprocess
import sys
import wave

import numpy as np
from scipy.signal import resample_poly

ROOT = Path(__file__).resolve().parents[1]
SRC = (Path(sys.argv[1]) if len(sys.argv)>1 else ROOT.parent/'witch')/'game/audio'
RATE = 32000

# Each row maps one action to relative gain, retrigger gap and its takes.
# Variations rotate without touching the random stream used by gameplay.
effects = {}
def add(folder, name, gain, gap, *takes):
    assert name not in effects
    effects[name] = (gain, gap, [folder+'/'+s for s in takes])

combat, machines, glass = 'combat_v1', 'combat_p3', 'sfx_v1'
sewing, field, items = 'sewing_v1', 'world_v1', 'item_v1'
monster, special = 'monsters_v1', 'enemy_v2'
add(combat, 'gear', .33, .155, 'shotgun_fire_1','shotgun_fire_2','shotgun_fire_3')
add(machines, 'gatling', .23, .09, 'gatling_shot_1','gatling_shot_2','gatling_shot_3')
add(machines, 'assemble', .19, 1.1, 'device_assemble')
add(machines, 'turret', .155, .29, 'turret_shot_1','turret_shot_2')
add(machines, 'call', .18, 1.6, 'artillery_call')
add(machines, 'boom', .32, .29, 'artillery_blast_1','artillery_blast_2')
add(machines, 'barrel', .145, .95, 'keg_roll')
add(machines, 'powder', .33, .32, 'keg_explode')
add(glass, 'clockwork', .18, 1, 'summon_assemble')
add(combat, 'detonate', .32, .4, 'automaton_explode_v1')
add(field, 'coil', .235, .55, 'discharge_zap_1')
add(machines, 'glass', .235, .22, 'glass_throw_v1')
add(glass, 'reflect', .15, .52, 'glass_reflect')
add(glass, 'scatter', .195, 1, 'glass_scatter')
add(glass, 'shatter', .25, .56, 'glass_shatter')
add(glass, 'ray', .17, 1.85, 'laser_ignite')
add('skill_expansion_v1', 'sun', .22, 1.8, 'solar_focus')
add(sewing, 'thread', .24, .2, 'scissors_swing')
add('sewing_v3', 'boomerang', .21, .25, 'flying')
add('sewing_v2', 'shear', .265, .34, 'scissors_cut')
add(sewing, 'needle', .16, .165, 'needle_flick')
add(sewing, 'stitch', .205, .42, 'thread_pull')
add(machines, 'spore', .235, .2, 'herb_seed_1','herb_seed_2')
add(machines, 'seedBurst', .22, .47, 'herb_host_burst')
add(machines, 'vine', .235, .44, 'herb_vine_1','herb_vine_2')
add(machines, 'mist', .17, 1, 'herb_steam')
add(combat, 'hit', .36, .16, 'shotgun_hit_1','shotgun_hit_2','shotgun_hit_3')
add(glass, 'glassHit', .28, .18, 'glass_hit_1','glass_hit_2')
add('sewing_v2', 'snipHit', .31, .18, 'scissors_hit')
add(machines, 'seedHit', .32, .18, 'herb_seed_hit')
add(combat, 'break', .35, .24, 'enemy_break_1','enemy_break_2','enemy_break_3')
add(combat, 'crit', .48, .34, 'crit_hit_1','crit_hit_2')
add(combat, 'hurt', .5, .48, 'player_hurt_v1')

# Windups, releases and impacts use separate cues even when they share a visual.
add(monster, 'rush', .32, .7, 'bench_dog_windup')
add(monster, 'iron', .32, .7, 'a2_hound_windup')
add(monster, 'chalk', .265, .88, 'q2_chalk_windup')
add(monster, 'dash', .21, .56, 'q2_chalk_attack')
add(monster, 'hound', .24, .6, 'bench_dog_attack')
add(monster, 'can', .2, .55, 'vending_attack')
add(monster, 'plaster', .18, .6, 'q2_chart_attack')
add(special, 'counter', .2, .6, 'checkout_attack_scan')
add(field, 'fuse', .2, .82, 'discharge_warn_1')
add(field, 'hiss', .31, 1.2, 'steam_warn_1')
add(field, 'vent', .285, .8, 'steam_burst_1')
add(monster, 'mineBurst', .24, .55, 'manhole_attack')
add(combat, 'warn', .325, 1.2, 'warn_latch')
add(combat, 'elite', .32, 1.2, 'warn_q4_threshold')
add(combat, 'danger', .445, 1.2, 'boss_telegraph')
add(combat, 'sluice', .42, 1.2, 'warn_a3_sluice_keeper')
add(special, 'boiler', .42, 1.2, 'warn_a3_boiler_named')
add(special, 'vault', .42, 1.2, 'warn_a3_vault_named')
add(special, 'checkout', .265, .5, 'checkout_attack_belt')
add(special, 'flood', .28, .6, 'pump_named_surge')
add(special, 'fire', .295, .6, 'boiler_named_burst')
add(special, 'gold', .26, .6, 'coineater_attack_spray')
add(special, 'slam', .31, .6, 'vault_named_slam')
add(glass, 'bossRush', .29, .6, 'boss_sweep')
add(combat, 'windup', .305, 1, 'warn_q5_exchange')
add(special, 'bossDown', .325, 1, 'wave_b_named_death','wave_c_named_death')

# Rewards, desks and one short location sound on dispatch.
add('interface_v1', 'select', .16, .075, 'ui_click')
add(items, 'coin', .18, .32, 'item_coin_t2_1','item_coin_t2_2')
add(items, 'drop', .24, .65, 'item_unique_chime')
add(field, 'box', .3, .44, 'cache_toolchest_1')
add(field, 'royal', .29, .5, 'vault_open_1')
add(machines, 'heal', .275, .65, 'herb_heal_dew')
add(field, 'magnet', .23, .6, 'resonance_pluck')
add('office_v1', 'level', .31, .8, 'level_up')
add('combo_v1', 'link', .215, .8, 'combo_stitch')
add('travel_v1', 'wave', .19, 1, 'waypoint_open')
add(special, 'drawGear', .24, .35, 'gacha_attack_crank')
add(field, 'drawPiece', .245, .35, 'a3_resonance_tile_chime')
add(glass, 'wear', .2, .14, 'outfit_change')
add(machines, 'forge', .27, .26, 'workshop_repair')
add(field, 'promote', .31, .5, 'shrine_bless_1')
add(items, 'unsocket', .19, .16, 'item_piece_1','item_piece_2')
add(field, 'socket', .23, .22, 'resonance_1','resonance_2','resonance_3')
add(items, 'engrave', .24, .3, 'item_coin_t4_1','item_coin_t4_2')
for i, name in enumerate(['mart_chime_1','culvert_drip_1','shipyard_gull_1','boiler_knock_1','a3_belltower_bell_1']):
    add('ambience_v1', 'route'+str(i), .17, 1, name)

# One needle strike from the machine loop. Combat schedules each downstroke.
add('sewing_v3', 'machine', .21, .04, 'machine_loop')
add(glass, 'focusBeam', .225, .12, 'glass_spark')

# Use the recorded Korean dialogue for these exact roles. Skip references to
# unavailable consumables, unimplemented abilities or other story missions.
lines = {}
for name, choices in dict(kang='4',porta='2314',kalla='2341',ella='3214',mare='42',
                          gear='312',glass='321',thread='214',spore='241').items():
    actor = dict(gear='machinery',thread='sewing',spore='herb').get(name,name)
    lines[name] = [f'hub_voices_v1/{actor}_0{i}' for i in choices]
    if name in ['gear','glass','thread','spore']:
        for cue, takes in [('strong','123'),('hp','23' if name in ['spore','thread'] else '2'),
                           ('drop',{'gear':'32','glass':'31','thread':'123','spore':'31'}[name])]:
            lines[name+'_'+cue] = [f'partner_voices_v1/{actor}_{cue}_0{i}' for i in takes]

def read_clip(path, speech):
    with wave.open(str(SRC/(path+'.wav')), 'rb') as wav:
        assert wav.getsampwidth()==2
        samples = np.frombuffer(wav.readframes(wav.getnframes()),dtype='<i2')
        x = samples.reshape(-1,wav.getnchannels()).mean(axis=1)/32768.
        factor = math.gcd(RATE,wav.getframerate())
        x = resample_poly(x,RATE//factor,wav.getframerate()//factor)
    if path=='sewing_v3/machine_loop':
        x=x[406*RATE//1000:490*RATE//1000]
    # Retain leading consonants and tails. Leave a little air on both ends.
    audible = np.flatnonzero(abs(x)>.001)
    x = x[max(0,audible[0]-RATE//100):audible[-1]+RATE//25]
    # Match the strongest 50 ms, so long decays don't amplify transients.
    width = min(len(x),RATE//20)
    power = np.cumsum(np.r_[0,x*x])
    rms = np.sqrt(np.max(power[width:]-power[:-width])/width)
    x *= min(.87/abs(x).max(), (.24 if speech else .20)/rms)
    x[:32] *= np.linspace(0,1,32)
    x[-160:] *= np.linspace(1,0,160)
    return x.astype('<f4').tobytes()

def pack(name, cues, speech=False):
    data = bytearray()
    index = {}
    for key, values in cues.items():
        takes = values if speech else values[2]
        clips = []
        for path in takes:
            data.extend(bytes(RATE//10*4))
            start = len(data)//4
            clip = read_clip(path,speech)
            data.extend(clip)
            clips.append([round(start/RATE,6),round(len(clip)/(4*RATE),6)])
        index[key] = clips if speech else [values[0],values[1],clips]
    data.extend(bytes(RATE//10*4))
    target = ROOT/'web/audio'/(name+'.mp3')
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(RATE),'-ac','1','-i','-',
                    '-codec:a','libmp3lame','-b:a','64k' if speech else '112k',str(target)],input=data,check=True)
    print(name,len(cues),'events',sum(len(v if speech else v[2]) for v in cues.values()),'clips',
          round(len(data)/4/RATE,2),'s',target.stat().st_size,'bytes')
    return index

if __name__=='__main__':
    with (ROOT/'web/original.js').open('w',encoding='utf-8',newline='\n') as f:
        print('// Generated by tools/import-sounds.py. Each take is [offset, length] in seconds.',file=f)
        for var, bank in [('originalEffects',pack('original',effects)),('originalLines',pack('voices',lines,True))]:
            print('const '+var+'={',file=f)
            for key,value in bank.items():
                print(' '+key+':'+json.dumps(value,separators=(',',':'))+',',file=f)
            print('};',file=f)

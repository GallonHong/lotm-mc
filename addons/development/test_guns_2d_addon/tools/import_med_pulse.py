"""Convert only the user-provided Cyber Armorer rig used by Life Pulse."""
from zipfile import ZipFile
import import_cyber_armorer as cy

def main():
    rp = cy.RP
    name = 'med_pulse'
    with ZipFile(cy.SOURCE) as archive:
        cy.export_item(archive, 'yukimura', name, 53, scale=.74)
        icon = rp / 'textures/items/med_pulse.png'
        icon.write_bytes(archive.read('assets/cyber_armorer/textures/gun/slot/yukimura.png'))
        atlas = rp / 'textures/item_texture.json'
        data = cy.read(atlas)
        data['texture_data']['test_gun_med_pulse'] = {'textures': 'textures/items/med_pulse'}
        cy.save(atlas, data)
        sounds = rp / 'sounds/sound_definitions.json'
        data = cy.read(sounds)
        for alias, event in cy.SOUNDS.items():
            original = alias.removeprefix('cyber_yukimura_')
            assert original != alias and original.isidentifier()
            path = 'sounds/med_pulse/' + original
            out = rp / (path+'.ogg')
            out.parent.mkdir(exist_ok=True, parents=True)
            out.write_bytes(archive.read('assets/cyber_armorer/tacz_sounds/yukimura/'+original+'.ogg'))
            data['sound_definitions'][event] = {'category':'player','sounds':[path]}
        cy.save(sounds, data)
    cy.save(rp / 'render_controllers/med_pulse.render_controllers.json',
            {'format_version':'1.8.0','render_controllers':cy.RC})
    for player in cy.PLAYERS:
        cy.patch_player(player)
        data = cy.read(player)
        pre = data['minecraft:client_entity']['description']['scripts']['pre_animation']
        for i,line in enumerate(pre):
            if 'test_gun:med_pulse' in line:
                continue
            if line.startswith('v.cyber_held ='):
                pre[i] = line.replace("v.tg3d_has_entity ? ", "v.tg3d_has_entity ? (q.is_item_name_any('slot.weapon.mainhand',0,'test_gun:med_pulse') ? 53 : ").replace(' : 0;',') : 0;')
            if line.startswith('variable.is_holding_pistol ='):
                pre[i] = line.replace("'test_gun:malorian_3516'", "'test_gun:med_pulse', 'test_gun:malorian_3516'")
            if line.startswith('variable.tg3d_trio_equipped_at =') and 'v.cyber_held == 53' not in line:
                pre[i] = line.replace('query.life_time - 2', 'query.life_time - (v.cyber_held == 53 ? 0 : 2)')
            if line == 'v.cyber_draw = 0;':
                pre[i] = 'v.cyber_draw = v.cyber_held == 53 && v.trio_camera && v.trio_action == 0 && !v.tg3d_ads_requested && !q.is_sprinting && (v.tg3d_trio_prev != 53 || v.cyber_draw) && q.life_time - v.tg3d_trio_equipped_at < 0.7083;'
        if not any('v.tg3d_gun == 53' in line for line in pre):
            i = next(i for i,line in enumerate(pre) if line.startswith('v.ob_kind = v.ob_active && v.tg3d_gun == 43'))
            pre.insert(i+1, 'v.ob_kind = v.ob_active && v.tg3d_gun == 53 && v.cyber_held == 53 ? v.tg3d_kind : v.ob_kind;')
        cy.save(player,data)

if __name__ == '__main__':
    main()

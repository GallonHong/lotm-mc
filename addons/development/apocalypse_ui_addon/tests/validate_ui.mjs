import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rp = path.join(root, "apocalypse_ui_rp");
const manifest = JSON.parse(fs.readFileSync(path.join(rp, "manifest.json"), "utf8"));
const ui = JSON.parse(fs.readFileSync(path.join(rp, "ui/server_form.json"), "utf8"));
const uiDefs = JSON.parse(fs.readFileSync(path.join(rp, "ui/_ui_defs.json"), "utf8"));

assert.equal(manifest.modules[0].type, "resources");
assert.equal(manifest.header.version.join("."), "1.2.42");
assert.deepEqual(uiDefs.ui_defs, ["ui/server_form.json", "ui/how_to_play_screen.json", "ui/how_to_play_common.json", "ui/hud_screen.json"]);
assert.equal(fs.existsSync(path.join(rp, "ui/server_form.json")), true, "server_form.json must exist in ui directory");
assert.equal(ui.namespace, "server_form");

// A real collection parent is required to bind the click to the correct slot.
const ctl = panel => Object.assign({}, ...panel.controls);
const hit = ui.terminal_hit;
for(const state of ['default','hover','pressed']) assert(ctl(hit)[hit[state+'_control']]);
assert(hit.bindings.some(b=>b.binding_type==='collection_details' && b.binding_collection_name==='form_buttons'));
for(const input of ['button.menu_select','button.menu_ok'])assert(hit.button_mappings.some(m=>m.from_button_id===input && m.to_button_id==='button.form_button_click'));
for(const [name,count] of Object.entries({apoc_survival_panel:17,survivor_book:9,player_status:16,terminal_trade:9,terminal_battle:6,estate_hub:6,battle_pass_rail_panel:11,daily_supply:4,travel:4,banking:3,consignment:4,social_hub:6,daily_quests:9,warp_atlas:8,lottery_gallery:5,lottery_draw:4,mission_board:9,potential:8,plot_claim:5,plot_desk:8,plot_visit:4,field_hub0:7,field_hub1:8,ticket_exchange:4,pass_tasks:11,prize_wheel:2})){
 const panel=ui[name], entries=ctl(panel).entries;
 assert.equal(entries.type,'collection_panel');
 assert.equal(entries.collection_name,'form_buttons');
 const tiles=Object.entries(ctl(entries));
 assert.deepEqual(tiles.map(([,t])=>t.collection_index),Array.from({length:count},(_,i)=>i));
 for(const [key,t] of tiles){
  const [x,y]=t.offset,[w,h]=t.size;
  assert(x>=0 && y>=0 && x+w<=panel.size[0] && y+h<=panel.size[1],name+'/'+key);
  const def=key.includes('@')?ui[key.split('.')[1]]:t;
  if(name==='player_status' && t.collection_index<12)assert.equal(def.type,'label');
  else assert(ctl(def)['hit@server_form.terminal_hit'],name+'/'+key);
  for(const [,b] of tiles.slice(t.collection_index+1)){
   const [u,v]=b.offset;
   assert(x+w<=u||u+b.size[0]<=x||y+h<=v||v+b.size[1]<=y,name+'/'+key);
  }
 }
}
assert.equal(ui.terminal_slide.anim_type,'offset');
assert(!ui.terminal_slide.next && ui.terminal_slide.duration<=.2);
assert(ctl(ui.apoc_survival_panel).entries.controls[4].harbor.controls[0].art.texture.endsWith('/gray_harbor'));
const templates=JSON.stringify(ui).matchAll(/@server_form\.([a-zA-Z_0-9]+)/g);
for (const [,ref] of templates) assert(Object.keys(ui).some(n=>n.split('@')[0]===ref),'missing template '+ref);
// Verify that custom_form and related controls exist so modal inputs/dropdowns never break
assert.ok(ui["custom_form@common_dialogs.main_panel_no_buttons"] || ui.custom_form, "custom_form must be preserved for ModalFormData");
assert.ok(ui.custom_input || ui["custom_input@settings_common.option_text_edit"], "custom_input must be preserved");
assert.ok(ui.custom_dropdown, "custom_dropdown must be preserved");

// Verify long_form dual branch
assert.ok(Array.isArray(ui.long_form?.controls), "long_form must contain controls for dual branch");
const longFormRaw = JSON.stringify(ui.long_form);
assert.match(longFormRaw, /default_long_form/);
assert.match(longFormRaw, /apoc_survival_form/);
assert.match(longFormRaw, /hope_post_form/);

// Verify title gate and 17 tiles (social is a first-level entry)
const raw = JSON.stringify(ui);
assert.match(raw, /§l§2幸存者联盟§r/);
assert.match(raw, /§l§2快乐101·贸易联盟§r/);
assert.match(raw, /§l§2末日生存联盟§r/);
assert.match(raw, /§l§6希望报/);
assert.match(raw, /hope_post_panel/);
assert.match(raw, /"paper_background"/, "hope post paper background control missing");
assert.match(raw, /"texture":\s*"textures\/ui\/apocalypse\/highlight"/, "hope post paper must reuse the highlight texture");
assert.doesNotMatch(raw, /"ignored":\s*true/, "no tile art or labels should be ignored");

for (let index = 0; index < 17; index++) {
  assert.match(raw, new RegExp(`"collection_index":\\s*${index}(?:[,}])`), `missing tile index ${index}`);
}
assert.match(raw, /textures\/ui\/FriendsIcon/);
assert.match(raw, /社交/);

for (const texture of [
  "gray_harbor", "shop", "lottery", "home", "teleport", "land", "bank", "market",
  "more", "world_event", "extraction", "scrim", "highlight", "welfare", "dungeon"
]) {
  assert.ok(fs.existsSync(path.join(rp, `textures/ui/apocalypse/${texture}.png`)), `missing texture ${texture}`);
}
assert.ok(fs.existsSync(path.join(rp, "textures/ui/apocalypse/hope_post_newspaper.png")), "generated Hope Post newspaper background missing");

console.log("Apocalypse Survival UI v1.2.42 validation passed.");

// All named screens, including Hope Post, suppress the scrolling fallback.
// Test the actual RP predicates rather than rendering a single page in isolation.
const branches = ctl(ui.long_form);
assert(!Object.keys(branches).some(k=>k.startsWith('default_long_form@')||k.startsWith('terminal_list@')));
const titles = c => {
 const expr=c.bindings.find(b=>b.target_property_name==='#visible').source_property_name;
 assert(expr.length<=220,expr);
 return [...expr.matchAll(/#title_text = '([^']+)'/g)].map(m=>m[1]);
};
let wrapper=branches.default_long_form;
const excluded=[];
while(wrapper.bindings){
 assert.equal(wrapper.visible,false);
 assert.match(wrapper.bindings[1].source_property_name,/^\(not /);
 excluded.push(...titles(wrapper));
 assert.equal(wrapper.controls.length,1);
 const [child]=Object.entries(ctl(wrapper));
 if(child[0]==='single@server_form.terminal_list')break;
 wrapper=child[1];
}
const routes = Object.entries(branches).filter(([k])=>k!=='default_long_form').flatMap(([key,opts])=>{
 const panel=opts.bindings?opts:ui[key.split('.')[1]];
 return titles(panel).map(t=>[t,key]);
});
assert.equal(new Set(routes.map(([t])=>t)).size,routes.length);
assert.deepEqual(excluded.sort(),routes.map(([t])=>t).sort());
assert.equal(Object.keys(ui).filter(k=>ui[k]?.factory?.name==='buttons' && ui[k].collection_name==='form_buttons').length,1);
for(const title of ['§l§2幸存者联盟§r','§l§6希望报','§l§e每日福利','§l§b玩家状态§r','§l§6生存联盟 · 今日委托','§l§b公共传送点','§l§6幸存者通行证 · 任务§r','§l§6幸存者通行证§r','任意第三方列表']){
 const matches=routes.filter(([name])=>name===title).length+Number(!excluded.includes(title));
 assert.equal(matches,1,title);
}
console.log('Exclusive routing:',routes.length,'reserved titles; one generic button factory.');

// The chat history screen and world position stay native. Move only passive messages.
const gameHUD=JSON.parse(fs.readFileSync(path.join(rp,"ui/hud_screen.json"),"utf8"));
assert.deepEqual(gameHUD["root_panel/chat_stack"].modifications,[{array_name:"controls",operation:"remove",control_name:"chat_panel"}]);
assert(gameHUD.root_panel.modifications[0].value.some(c=>Object.hasOwn(c,"apoc_chat_dock@hud.apoc_chat_dock")));
assert.equal(gameHUD.apoc_chat_dock.anchor_from,"top_right");
assert.equal(ctl(gameHUD.hope_tracker).mission_card.anchor_from,"top_left");
assert.equal(ctl(gameHUD.apoc_chat_dock)["chat_panel@hud.chat_panel"].clips_children,true);
assert(JSON.stringify(ctl(gameHUD.apoc_chat_dock).squad_clearance).includes("【小队】"));
assert.equal(gameHUD["chat_panel/stack_panel"].$apoc_rows,3);
assert.deepEqual(gameHUD["chat_panel/stack_panel"].variables,[{requires:"$desktop_screen",$apoc_rows:5}]);
assert.equal(gameHUD["chat_grid_item/chat_background"].alpha,.25);
for(const anim of ["anim_chat_txt_wait","anim_chat_bg_wait"])assert.equal(gameHUD[anim].duration,6);
console.log("Chat placement, preserved quest anchor, row limits and fade settings passed.");

const homeTiles=ctl(ctl(ui.apoc_survival_panel).entries);
assert.equal(homeTiles.story.collection_index,16);
assert.equal(homeTiles.harbor.collection_index,4);
assert.equal(homeTiles.story.size[0],homeTiles.harbor.size[0]);
assert.match(JSON.stringify(ui.terminal_battle),/封锁街区 · 4 对 4 占点/);
assert(!JSON.stringify(ui.terminal_battle).includes("六分街"));

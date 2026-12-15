import assert from "node:assert/strict";
import {existsSync, readFileSync} from "node:fs";

const rp = new URL("../apocalypse_ui_rp/", import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path, rp), "utf8"));
const ui = json("ui/server_form.json");
const hud = json("ui/hud_screen.json");
const controls = panel => Object.assign({}, ...panel.controls);
const branches = controls(ui.long_form);
const fallback = branches.default_long_form;
for (const [branch, title, count] of [
  ["radio@server_form.pvp_radio", "战术无线电", 9],
  ["results@server_form.pvp_results", "争夺战战绩", 57]
]) {
  assert.ok(branches[branch]);
  const panel = ui[branch.split(".")[1]];
  assert.equal(panel.bindings[1].source_property_name, "(#title_text = '" + title + "')");
  assert.ok(fallback.bindings[1].source_property_name.includes(panel.bindings[1].source_property_name));
  // A plain panel ignores its children's collection_index at runtime.
  // Only the entries belong to the collection, never the artwork or headings.
  const entries = controls(panel).entries;
  assert.equal(entries.type, "collection_panel");
  assert.equal(entries.collection_name, "form_buttons");
  assert.ok(Object.values(controls(panel)).every(c => !("collection_index" in c)));
  assert.ok(panel.size[0] <= 320 && panel.size[1] <= 180);
  const cells = Object.values(controls(entries));
  assert.deepEqual(cells.map(c => c.collection_index), Array.from({length: count}, (_, i) => i));
  const rects = cells.map((c,i) => {
    const isExit = i === count-1, radio = count === 9;
    const key = isExit ? (radio ? "cancel" : "close") : radio ? "order_"+i : "row_"+Math.floor(i/7)+"_"+i%7;
    const template = isExit ? "pvp_close" : radio ? "pvp_order" : "pvp_stat_cell";
    assert.equal(controls(entries)[key+"@server_form."+template], c);
    const item = ui[template];
    const action = radio || isExit;
    const label = action ? controls(item)[isExit ? "label" : "command"] : item;
    assert.equal(label.type,"label");
    assert.equal(label.font_size,"normal");
    assert.equal(label.text,"#form_button_text");
    assert.deepEqual(label.bindings,[{binding_name:"#form_button_text",binding_type:"collection",binding_collection_name:entries.collection_name}]);
    if (action) {
      assert.deepEqual(controls(item)["hit@server_form.pvp_click"], {});
      assert.equal(ui.pvp_click.bindings[0].binding_collection_name, entries.collection_name);
    } else {
      assert.equal(c.offset[0],controls(panel)["header_"+i%7].offset[0]);
      assert.equal(c.offset[1],controls(panel)["tint_"+Math.floor(i/7)].offset[1]);
      // The match report budgets 16 narrow characters, or 14 plus an MVP star.
      if (i%7===0) assert.ok(c.size[0] >= Math.max(16*6,14*6+9)+4);
      else assert.ok(c.size[0] >= (i%7>=5?32:22));
    }
    if (radio && !isExit) assert.deepEqual(c.$origin,[i*12,0]);
    const [w,h] = c.size || item.size;
    const [x,y] = c.offset;
    assert.ok(Math.abs(x) + w / 2 <= panel.size[0] / 2);
    assert.ok(Math.abs(y) + h / 2 <= panel.size[1] / 2);
    return {x,y,w,h};
  });
  for (const [i,a] of rects.entries()) for (const b of rects.slice(i+1)) {
    assert.ok(Math.abs(a.x-b.x)*2 >= a.w+b.w || Math.abs(a.y-b.y)*2 >= a.h+b.h);
  }
}
for(const [sprite,width,height] of [[controls(ui.pvp_radio).dial,240,144],[controls(ui.pvp_results).frame,310,174],[controls(ui.pvp_order).symbol,96,12]]){
  const file = new URL(sprite.texture+".png",rp);
  assert.ok(existsSync(file));
  const png = readFileSync(file);
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[width,height]);
}
assert.equal(controls(ui.pvp_order).symbol.uv,"$origin");
assert.deepEqual(controls(ui.pvp_order).symbol.uv_size,[12,12]);
const command = controls(ui.pvp_order).command;
assert.ok(command.font_scale_factor > 1 && 4*9*command.font_scale_factor <= command.size[0]);
assert.equal(ui.pvp_click.bindings[0].binding_type, "collection_details");
assert.deepEqual(ui.pvp_click.button_mappings.map(b=>[b.from_button_id,b.mapping_type]),[["button.menu_select","pressed"],["button.menu_ok","focused"]]);
assert.ok(ui.pvp_click.button_mappings.every(b => b.to_button_id === "button.form_button_click"));
assert.ok(hud.hud_title_text.bindings[1].source_property_name.includes("【争夺战】"));
assert.ok(hud.apoc_match_display.bindings[1].source_property_name.includes("(not "));
for (const [name, tag] of [["match","【争夺战】"], ["squad","【小队】"]]) {
  const outer = controls(hud.apoc_match_display)[name];
  assert.equal(outer.anchor_from, name === "match" ? "top_middle" : "top_right");
  assert.equal(outer.anchor_from,outer.anchor_to);
  const plate = controls(outer).plate;
  assert.ok([outer.size[1],plate.size[1]].every(s=>s.startsWith("100%c")));
  if (name === "squad") assert.ok([outer.size[0],plate.size[0]].every(s=>s.startsWith("100%c")));
  const label = controls(plate).copy;
  assert.equal(label.font_size,"normal");
  assert.ok(label.bindings[1].source_property_name.includes(tag));
}
const match = controls(hud.apoc_match_display).match;
const plate = controls(match).plate;
const {capture,copy} = controls(plate);
assert.equal(capture.anchor_from,"bottom_middle");
assert.equal(capture.anchor_to,"bottom_middle");
// %c sums sibling widths in Bedrock. The score and meter share a column,
// so keep a single fixed width with room for three-digit scores and overtime.
assert.ok(match.size[0] >= 150 && match.size[0] <= 166);
assert.equal(plate.size[0],"100%");
assert.deepEqual(match.offset,[0,15]);
assert.equal(copy.font_scale_factor,1.1);
assert.deepEqual(capture.size,[128,4]);
assert.ok(match.size[0]-capture.size[0]>=32);
assert.ok(14/2-copy.offset[1] >= capture.size[1]-capture.offset[1]+1);
for(const bar of [capture,hud.apoc_capture_fill]){
  assert.equal(bar.bindings[0].binding_name,"#hud_title_text_string");
  assert.equal(bar.bindings[1].target_property_name,"#visible");
}
assert.equal(hud.apoc_capture_fill.bindings[1].source_property_name,"$stage");
assert.equal(hud.apoc_capture_fill.anchor_from,"left_middle");
assert.ok(hud.apoc_capture_gap.layer>hud.apoc_capture_fill.layer);
for(let i=1;i<=8;i++){
  const stage = controls(capture)["stage_"+i+"@hud.apoc_capture_fill"];
  assert.deepEqual(stage.size,[i*capture.size[0]/8,capture.size[1]]);
  assert.ok(stage.$stage.includes("'"+i+"/8秒'"));
}
// Bedrock merges the vanilla image's texture into this override. Hiding just
// the root must leave the child message and ammo fade animations independent.
assert.equal(hud.hud_actionbar_text.type,"image");
assert.equal(hud.hud_actionbar_text.alpha,0);
assert.equal(hud.hud_actionbar_text.propagate_alpha,false);
const messages = controls(hud.hud_actionbar_text);
const note = hud.apoc_actionbar_message;
assert.equal(note.alpha,"@hud.anim_actionbar_text_background_alpha_out");
assert.equal(note.property_bag["#ab_raw"],"$actionbar_text");
assert.equal(controls(note).actionbar_message.alpha,"@hud.anim_actionbar_text_alpha_out");
assert.equal(note.anchor_from,"bottom_middle");
const noAmmo = "((#ab_raw - '【弹药栏】') = #ab_raw)";
const noRoute = "((#ab_raw - '路程约') = #ab_raw)";
for (const [name,y,condition] of [["ordinary",-68,noRoute],["route",-92,"(not "+noRoute+")"]]) {
  const message = messages[name+"_message@hud.apoc_actionbar_message"];
  assert.deepEqual(message.offset,[0,y]);
  assert.deepEqual(message.bindings,[{
    binding_type:"view",source_property_name:"("+noAmmo+" and "+condition+")",target_property_name:"#visible"
  }]);
}
const marked=hud.apoc_vitals.bindings[0].source_property_name;
assert.equal(messages.ammo_message.bindings[0].source_property_name,"((not "+noAmmo+") and (not "+marked+"))");
assert.equal(messages.ammo_with_vitals.bindings[0].source_property_name,"((not "+noAmmo+") and "+marked+")");
assert(messages.ammo_with_vitals.clips_children);
assert.equal(controls(messages.ammo_with_vitals).ammo_lines.text,'$actionbar_text');
assert.equal(hud.apoc_status_stack.anchor_from,'bottom_left');
assert.equal(hud.apoc_status_stack.controls[1].task_measure.size[0],hud.valley_dev_display.controls[0].valley_progress.size[0]);
assert.equal(hud.apoc_status_stack.controls[1].task_measure.alpha,0);
const vitals=controls(hud.apoc_vitals);
assert(vitals.values.clips_children);
assert.equal(controls(vitals.values).digits.text,'$actionbar_text');
assert(!vitals.ground&&!vitals.edge);
assert.equal(vitals.bars.clips_children,true);
assert.equal(vitals.water_label.text,'水分');
assert.equal(vitals.armor_label.text,'护甲');
assert.equal(vitals.water_label.bindings[0].source_property_name,'(not '+vitals.armor_label.bindings[0].source_property_name+')');
assert.deepEqual(controls(vitals.bars).seam_fill.offset,[1,-30]);
assert(vitals.values.offset[0]>vitals.bars.offset[0]+vitals.bars.size[0]);
assert(vitals.backrooms_sanity.bindings[0].source_property_name.includes('低温'));
assert.equal(controls(vitals.bars).digits.offset[1],-30);
assert.equal(controls(messages.ammo_with_vitals).ammo_lines.offset[1],-70);
assert(!JSON.stringify(hud.apoc_vitals).includes('_bar@'));
assert.equal(hud.item_name_text.visible,false);
assert.equal(messages.ammo_message.alpha,"@hud.anim_actionbar_text_alpha_out");
assert.ok(JSON.stringify(hud.hud_actionbar_text).includes("【弹药栏】"));
assert.ok(hud.apoc_tactical_crosshair_factory);
console.log("PvP UI: collection parents, text and click bindings, hit areas, score columns, sprites and HUD channels checked");

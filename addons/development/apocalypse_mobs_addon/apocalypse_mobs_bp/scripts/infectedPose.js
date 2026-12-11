export function infectedPose(entity, name, controller = "apoc_infected_skill") {
 try {
  entity.playAnimation("animation.apoc.infected_skill." + name, {
   controller, stopExpression: "query.all_animations_finished", blendOutTime: 0.08
  });
 } catch {}
}

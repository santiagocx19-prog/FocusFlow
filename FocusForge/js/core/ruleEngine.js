export class RuleEngine {
  constructor() {
    this.rules = [];
  }

  registerRule(name, when, then) {
    this.rules.push({ name, when, then });
  }

  run(context) {
    this.rules.forEach((rule) => {
      if (rule.when(context)) {
        rule.then(context);
      }
    });
  }
}

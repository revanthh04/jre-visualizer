// ═══════════════════════════════════════
// JRE Visualizer — State Manager
// ═══════════════════════════════════════

export class StateManager {
  constructor() {
    this.snapshots = [];
    this.currentStep = -1;
  }

  load(snapshots) {
    this.snapshots = snapshots;
    this.currentStep = 0;
  }

  getCurrentSnapshot() {
    if (this.currentStep < 0 || this.currentStep >= this.snapshots.length) return null;
    return this.snapshots[this.currentStep];
  }

  getPreviousSnapshot() {
    if (this.currentStep <= 0) return null;
    return this.snapshots[this.currentStep - 1];
  }

  nextStep() {
    if (this.currentStep < this.snapshots.length - 1) {
      this.currentStep++;
      return this.getCurrentSnapshot();
    }
    return null;
  }

  prevStep() {
    if (this.currentStep > 0) {
      this.currentStep--;
      return this.getCurrentSnapshot();
    }
    return null;
  }

  reset() {
    this.currentStep = 0;
    return this.getCurrentSnapshot();
  }

  getTotalSteps() {
    return this.snapshots.length;
  }

  getCurrentStepNumber() {
    return this.currentStep + 1;
  }

  isAtStart() {
    return this.currentStep <= 0;
  }

  isAtEnd() {
    return this.currentStep >= this.snapshots.length - 1;
  }

  hasSnapshots() {
    return this.snapshots.length > 0;
  }

  clear() {
    this.snapshots = [];
    this.currentStep = -1;
  }
}

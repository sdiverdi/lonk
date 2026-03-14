const AudioCtor = window.AudioContext || window.webkitAudioContext;

class SynthAudio {
    constructor() {
        this.context = null;
        this.master = null;
        this.musicEvent = null;
        this.currentMode = "silent";
    }

    ensureContext() {
        if (!AudioCtor) {
            return null;
        }

        if (!this.context) {
            this.context = new AudioCtor();
            this.master = this.context.createGain();
            this.master.gain.value = 0.1;
            this.master.connect(this.context.destination);
        }

        return this.context;
    }

    resume() {
        const context = this.ensureContext();
        if (context && context.state === "suspended") {
            context.resume();
        }
    }

    stopMusic() {
        if (this.musicEvent) {
            this.musicEvent.remove(false);
            this.musicEvent = null;
        }
        this.currentMode = "silent";
    }

    note(frequency, duration, type = "square", volume = 0.06, when = 0) {
        const context = this.ensureContext();
        if (!context) {
            return;
        }

        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const start = context.currentTime + when;
        const end = start + duration;

        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, end);

        oscillator.connect(gain);
        gain.connect(this.master);
        oscillator.start(start);
        oscillator.stop(end + 0.02);
    }

    chord(frequencies, duration, type = "triangle", volume = 0.04, when = 0) {
        frequencies.forEach((frequency, index) => {
            this.note(frequency, duration, type, volume, when + index * 0.01);
        });
    }

    playMusic(scene, mode) {
        if (this.currentMode === mode && this.musicEvent) {
            return;
        }

        this.stopMusic();
        this.currentMode = mode;

        const patterns = {
            title: [
                { chord: [261.63, 329.63, 392.0], length: 0.28 },
                { note: 523.25, length: 0.18 },
                { note: 392.0, length: 0.18 },
                null,
                { chord: [293.66, 369.99, 440.0], length: 0.28 },
                { note: 587.33, length: 0.18 },
                { note: 440.0, length: 0.18 },
                null
            ],
            overworld: [
                { note: 392.0, length: 0.16 },
                { note: 440.0, length: 0.16 },
                { note: 523.25, length: 0.22 },
                null,
                { note: 587.33, length: 0.16 },
                { note: 523.25, length: 0.16 },
                { note: 440.0, length: 0.22 },
                null
            ],
            dungeon: [
                { note: 196.0, length: 0.18, type: "sawtooth" },
                null,
                { note: 233.08, length: 0.18, type: "sawtooth" },
                null,
                { note: 174.61, length: 0.18, type: "triangle" },
                null,
                { note: 146.83, length: 0.22, type: "triangle" },
                null
            ],
            boss: [
                { chord: [220.0, 261.63], length: 0.24, type: "sawtooth" },
                { note: 329.63, length: 0.12, type: "square" },
                { chord: [246.94, 293.66], length: 0.24, type: "sawtooth" },
                { note: 349.23, length: 0.12, type: "square" },
                { chord: [220.0, 261.63], length: 0.24, type: "sawtooth" },
                { note: 392.0, length: 0.12, type: "square" },
                { chord: [196.0, 246.94], length: 0.28, type: "triangle" },
                null
            ],
            gameover: [
                { note: 261.63, length: 0.2, type: "triangle" },
                { note: 233.08, length: 0.2, type: "triangle" },
                { note: 196.0, length: 0.28, type: "triangle" },
                null,
                null,
                null,
                null,
                null
            ]
        };

        const sequence = patterns[mode] || patterns.overworld;
        let step = 0;

        this.musicEvent = scene.time.addEvent({
            delay: 260,
            loop: true,
            callback: () => {
                const event = sequence[step % sequence.length];
                step += 1;

                if (!event) {
                    return;
                }

                if (event.chord) {
                    this.chord(event.chord, event.length, event.type || "triangle", 0.03);
                } else if (event.note) {
                    this.note(event.note, event.length, event.type || "square", 0.04);
                }
            }
        });
    }

    attack() {
        this.note(440.0, 0.08, "square", 0.05);
        this.note(659.25, 0.05, "triangle", 0.03, 0.02);
    }

    hurt() {
        this.note(196.0, 0.12, "sawtooth", 0.07);
        this.note(164.81, 0.14, "triangle", 0.05, 0.03);
    }

    pickup() {
        this.note(659.25, 0.08, "square", 0.05);
        this.note(880.0, 0.08, "triangle", 0.04, 0.05);
    }

    chest() {
        this.chord([392.0, 523.25, 659.25], 0.18, "triangle", 0.035);
    }

    unlock() {
        this.note(523.25, 0.08, "triangle", 0.05);
        this.note(783.99, 0.1, "square", 0.04, 0.06);
    }

    victory() {
        this.chord([523.25, 659.25, 783.99], 0.25, "triangle", 0.04);
        this.chord([587.33, 783.99, 987.77], 0.25, "triangle", 0.04, 0.25);
    }
}

export const audio = new SynthAudio();
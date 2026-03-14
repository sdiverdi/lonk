const refs = {
    area: null,
    health: null,
    shards: null,
    keys: null,
    rupees: null,
    input: null,
    message: null
};

function setText(ref, value) {
    if (ref) {
        ref.textContent = value;
    }
}

export function initHud() {
    refs.area = document.querySelector("#area-name");
    refs.health = document.querySelector("#health-readout");
    refs.shards = document.querySelector("#shard-readout");
    refs.keys = document.querySelector("#key-readout");
    refs.rupees = document.querySelector("#rupee-readout");
    refs.input = document.querySelector("#input-readout");
    refs.message = document.querySelector("#message-text");
}

export const hud = {
    setArea(value) {
        setText(refs.area, value);
    },

    setStats({ health, shards, keys, rupees }) {
        setText(refs.health, health);
        setText(refs.shards, shards);
        setText(refs.keys, keys);
        setText(refs.rupees, rupees);
    },

    setInput(value) {
        setText(refs.input, value);
    },

    setMessage(value) {
        setText(refs.message, value);
    },

    setScreen(area, message = "") {
        this.setArea(area);
        this.setStats({ health: "-", shards: "-", keys: "-", rupees: "-" });
        if (message) {
            this.setMessage(message);
        }
    }
};
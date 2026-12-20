<script setup lang="ts">
defineProps<{ diagram: 'build' | 'task', standard?: string, direct?: string }>()

const actors = ['Pumpkin', 'SDK', 'Plugin']
const calls = [
    { from: 0, to: 1, label: 'handle-task' },
    { from: 1, to: 2, label: 'inspect(server)' },
    { from: 2, to: 0, label: 'getAllEnchantmentIdsAsync()' },
    { from: 2, to: 1, label: 'tasks.then(pending, report, version)' },
    { from: 2, to: 1, label: 'return', reply: true },
    { from: 1, to: 0, label: 'WAIT', wait: true, reply: true },
    { from: 0, to: 1, label: '[callback](handle, status)', wait: true },
    { from: 1, to: 2, label: 'report(ids, version)' },
    { from: 2, to: 1, label: 'return', reply: true },
    { from: 1, to: 0, label: 'EXIT', reply: true },
]
</script>

<template>
    <figure v-if="diagram === 'build'" class="diagram">
        <div class="path">
            <div class="sources">
                <div>
                    <strong>{{ standard }}</strong>
                    <b>std.os.wasi.fd_read</b>
                    <span>Preview 1</span>
                    <span class="adapter">zig-wasi-p3 · P1 → P3</span>
                    <span class="mobile-target">wasi:filesystem/types@0.3.0</span>
                </div>
                <div>
                    <strong>{{ direct }}</strong>
                    <b>pumpkin.files.readAsync</b>
                    <span>tasks.then</span>
                </div>
            </div>
            <span class="target">wasi:filesystem/types@0.3.0</span>
        </div>
    </figure>

    <figure v-else class="diagram" aria-label="inspect → tasks.then → report">
        <div class="sequence">
            <div class="actors" aria-hidden="true">
                <strong v-for="actor in actors" :key="actor">{{ actor }}</strong>
            </div>
            <div v-for="(call, index) in calls" :key="index" class="step" :class="{ wait: call.wait }">
                <b v-if="call.label === 'WAIT'" class="condition">pending.ready() == false</b>
                <span class="route">{{ actors[call.from] }} → {{ actors[call.to] }}</span>
                <span class="arrow" :class="{ left: call.from > call.to, reply: call.reply }"
                    :style="{ gridColumn: (Math.min(call.from, call.to) + 1) + ' / ' + (Math.max(call.from, call.to) + 1) }">
                    <span>{{ call.label }}</span>
                </span>
            </div>
        </div>
    </figure>
</template>

<style scoped>
.diagram {
    --accent: var(--vp-c-brand-3);
    --line: color-mix(in srgb, var(--vp-c-text-2) 35%, transparent);
    container-type: inline-size;
    margin: 24px 0;
    border: 1px solid var(--vp-c-divider);
    border-radius: 12px;
    background: var(--vp-c-bg-alt);
    overflow: hidden;
    font: 0.9375rem/1.5 var(--vp-font-family-mono);
    text-align: center;
    overflow-wrap: anywhere;
}
.dark .diagram { --accent: var(--vp-c-brand-1); }
strong { font: 600 1rem/1.5 var(--vp-font-family-base); }
b { color: var(--accent); font-weight: 600; }
.path { padding: 18px 12px; }
.path strong { display: block; margin-bottom: 14px; }
.path b, .path span { display: block; }
.path .adapter { color: var(--accent); }
.path span::before {
    content: '↓';
    display: block;
    color: var(--vp-c-text-2);
    line-height: 1.6;
}
.sources { display: grid; grid-template-columns: 1fr 1fr; }
.sources > div { display: flex; flex-direction: column; }
.sources > div::after {
    content: '';
    flex: 1;
    min-height: 16px;
    width: 50%;
    margin-top: 8px;
    border-bottom: 2px solid var(--line);
}
.sources > div:first-child::after {
    align-self: end;
    border-left: 2px solid var(--line);
    border-bottom-left-radius: 8px;
}
.sources > div:last-child::after {
    border-right: 2px solid var(--line);
    border-bottom-right-radius: 8px;
}
.path .mobile-target { display: none; }
.target, .mobile-target {
    color: var(--vp-c-text-1);
    font-weight: 600;
}
.sequence { padding: 16px 0; }
.actors { display: flex; justify-content: space-between; padding: 0 2%; }
.actors strong {
    width: 18%;
    padding: 8px 0;
    border: 1px solid var(--vp-c-divider);
    border-radius: 8px;
    background: var(--vp-c-bg-soft);
}
.step {
    display: grid;
    grid-template-columns: 1fr 1fr;
    padding: 10px 11%;
    background-image: linear-gradient(var(--line), var(--line));
    background-size: 1px 100%;
    background-position: center;
    background-repeat: no-repeat;
    position: relative;
}
.step::before {
    content: '';
    position: absolute;
    inset: 0 11%;
    border-inline: 1px solid var(--line);
}
.wait { background-color: var(--vp-c-brand-soft); }
.step:has(.condition) { background-image: none; }
.condition { grid-column: 1 / -1; margin-bottom: 4px; }
.arrow {
    position: relative;
    border-bottom: 2px solid var(--accent);
    padding: 0 5px 5px;
}
.arrow span, .condition { position: relative; background: var(--vp-c-bg-alt); }
.wait .arrow span, .condition { background: transparent; }
.arrow::after {
    content: '';
    position: absolute;
    right: 0;
    bottom: -6px;
    border-block: 5px solid transparent;
    border-left: 9px solid var(--accent);
}
.left::after { left: 0; right: auto; transform: rotate(180deg); }
.reply { border-bottom-style: dashed; color: var(--vp-c-text-2); }
.route { position: absolute; clip-path: inset(50%); }
@container (max-width: 540px) {
    .sources, .path .mobile-target { display: block; }
    .sources > div::after { display: none; }
    .sources > div + div {
        margin-top: 16px;
        padding-top: 16px;
        border-top: 1px dashed var(--line);
    }
}
@container (max-width: 570px) {
    .actors, .step::before, .arrow::after { display: none; }
    .sequence { padding: 0; }
    .step {
        display: flex;
        flex-direction: column;
        padding: 10px 16px;
        background-image: none;
        text-align: left;
        border-bottom: 1px solid var(--vp-c-divider);
    }
    .route {
        position: static;
        clip-path: none;
        color: var(--accent);
        font: 600 0.875rem/1.6 var(--vp-font-family-base);
    }
    .arrow { padding: 0; border: none; }
    .arrow span { background: transparent; }
}
</style>

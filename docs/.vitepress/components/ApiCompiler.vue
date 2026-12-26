<script setup lang="ts">
defineProps<{ diagram: 'build' | 'teleport' | 'internals', left: string, right: string, packageLabel?: string }>()
</script>

<template>
    <figure class="diagram">
        <template v-if="diagram === 'build'">
            <div class="inputs">
                <div><b>pumpkin-plugin-host</b><span>#[api]</span></div>
                <div><b>pumpkin-core</b><span>#[derive(Event)]</span></div>
            </div>
            <b>pumpkin-api-compiler</b>
            <span>pumpkin:plugin@0.2.1</span>
        </template>
        <template v-else-if="diagram === 'internals'">
            <div class="inputs">
                <div><b>api::collect</b><span>Interface, Operation</span></div>
                <div><b>events::collect</b><span>Event, Field</span></div>
            </div>
            <b>{{ packageLabel ?? 'WIT package' }}</b>
            <span>wit_parser::Resolve</span>
        </template>
        <b v-else>PlayerTeleportEvent</b>
        <div class="branches">
            <div>
                <strong>{{ left }}</strong>
                <template v-if="diagram === 'build'">
                    <b>pumpkin-wasm-host</b>
                    <span>api_host.rs</span>
                    <span>event_bindings.rs</span>
                </template>
                <template v-else-if="diagram === 'internals'">
                    <b>prepare_bindings</b>
                    <span>OUT_DIR/api_host.rs</span>
                </template>
                <template v-else>
                    <b>set-player-teleport</b>
                    <span>player, from, to</span>
                    <span>cancelled</span>
                </template>
            </div>
            <div>
                <strong>{{ right }}</strong>
                <template v-if="diagram === 'build'">
                    <b>pumpkin-plugin-api</b>
                    <span>sdk.rs</span>
                    <span>event_bindings.rs</span>
                </template>
                <template v-else-if="diagram === 'internals'">
                    <b>sync_package</b>
                    <span>wit/plugin.wit</span>
                </template>
                <template v-else>
                    <b>set-teleport-details</b>
                    <span>yaw, pitch</span>
                    <span>cause</span>
                </template>
            </div>
        </div>
    </figure>
</template>

<style scoped>
.diagram {
    --line: color-mix(in srgb, var(--vp-c-text-2) 35%, transparent);
    container-type: inline-size;
    margin: 24px 0;
    padding: 18px 12px;
    border: 1px solid var(--vp-c-divider);
    border-radius: 12px;
    background: var(--vp-c-bg-alt);
    font: 0.9375rem/1.5 var(--vp-font-family-mono);
    text-align: center;
    overflow-wrap: anywhere;
}
strong { font: 600 1rem/1.5 var(--vp-font-family-base); }
b { color: var(--vp-c-brand-3); font-weight: 600; }
.dark b { color: var(--vp-c-brand-1); }
span, b { display: block; }
.diagram > span::before, .branches b::after {
    content: '↓';
    display: block;
    color: var(--vp-c-text-2);
}
.inputs, .branches { display: grid; grid-template-columns: 1fr 1fr; }
.inputs { margin-bottom: 14px; }
.branches { margin-top: 14px; }
.inputs > div::after, .branches > div::before {
    content: '';
    display: block;
    width: 50%;
    height: 16px;
    margin-bottom: 8px;
    border-top: 2px solid var(--line);
}
.inputs > div:first-child::after, .branches > div:first-child::before {
    margin-left: auto;
    border-left: 2px solid var(--line);
    border-top-left-radius: 8px;
}
.inputs > div:last-child::after, .branches > div:last-child::before {
    border-right: 2px solid var(--line);
    border-top-right-radius: 8px;
}
.inputs > div::after { transform: scaleY(-1); margin-block: 8px 0; }
.branches b { margin-top: 8px; }
@container (max-width: 500px) {
    .inputs, .branches { display: block; }
    .inputs { border-bottom: 1px dashed var(--line); padding-bottom: 12px; }
    .inputs > div + div { margin-top: 12px; }
    .inputs > div::after { display: none; }
    .branches > div { padding-top: 12px; border-top: 1px dashed var(--line); }
    .branches > div + div { margin-top: 14px; }
    .branches > div::before { display: none; }
}
</style>

<script lang="ts">

    import '../app.css';
    import ThemeSelector from '#lib/components/theme-selector.svelte';
    import { Toaster } from '#lib/components/ui/sonner/index.ts';
    import { ModeWatcher } from 'mode-watcher';
    import { PUBLIC_BASE_PATH } from '$app/env/public';

    let { children } = $props();

</script>

<ModeWatcher />
<Toaster />
<!-- navigation bar -->

<header
    class="sticky top-0 right-0 left-0 flex justify-center z-50 backdrop-blur py-4 px-4 lg:px-8"
>
    <div
        class="flex items-center justify-between w-full max-w-7xl"
    >
        <a href={PUBLIC_BASE_PATH} class="cursor-pointer">
            <img
                class="w-24 hidden dark:block"
                src="logo_white.svg"
                alt="HNU Logo"
            />

            <img
                class="w-24 block dark:hidden"
                src="logo_black.svg"
                alt="HNU Logo"
            />
        </a>
        <div class="flex space-x-2">
            <ThemeSelector/>
        </div>
    </div>
</header>

{@render children()}

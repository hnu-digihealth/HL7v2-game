<script lang="ts">

    import { userPrefersMode, resetMode, setMode } from "mode-watcher"
    import { buttonVariants } from "#lib/components/ui/button/index.ts"
    import {
        DropdownMenu,
        DropdownMenuContent,
        DropdownMenuItem,
        DropdownMenuTrigger
    } from "#lib/components/ui/dropdown-menu/index.ts"
    import { MoonIcon, SunIcon, SunMoonIcon } from "@lucide/svelte"

</script>

<DropdownMenu>
    <DropdownMenuTrigger class={buttonVariants({ variant: "ghost", size: "icon" })}>
        {#if userPrefersMode.current === "light"}
            <SunIcon class="size-[1.2rem]"/>
        {:else if userPrefersMode.current === "dark"}
            <MoonIcon class="size-[1.2rem]"/>
        {:else}
            <SunMoonIcon class="size-[1.2rem]"/>
        {/if}
        <span class="sr-only">Toggle theme</span>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
        <DropdownMenuItem onclick={() => setMode("light")}>
            <SunIcon/>
            Light
        </DropdownMenuItem>
        <DropdownMenuItem onclick={() => setMode("dark")}>
            <MoonIcon/>
            Dark
        </DropdownMenuItem>
        <DropdownMenuItem onclick={() => resetMode()}>
            <SunMoonIcon/>
            System
        </DropdownMenuItem>
    </DropdownMenuContent>
</DropdownMenu>

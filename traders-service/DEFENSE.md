# Defense layout adapter

Enabled in Offline 1.3. User guide and verification: ../docs/TRADERS_VERTEIDIGUNG_HOTKEYS_2026-11-05.md.

Runtime: defense-wasm.mjs exports existing DOSBox-X memory functions from a SHA-pinned, in-memory WASM module; no vendor file changes. defense-bridge.mjs validates the running DOS image using IRQ1 and entry bytes, then installs PSP trampolines. defense-bootstrap.asm allocates a permanent 0x2010-byte block using the original private allocator 1957:02cc. Do not replace it with DOS AH48 allocation or repurpose the graphics buffer at DS:4604.

The resident helper hooks the original reset call at image0619:014a (after cursor undraw and preceding frame flush) and exit call at0619:0278. Main data segment is image29d2; all addresses relocate with the running DOS image. The helper uses the original draw queue and inventory renderer. The phase marker is set only by the defense hook and cleared by its exit, because mode13/14 values are reused in other phases. Memory writes are confined to the authenticated player's quarter/stocks and renderer state. Apply compares expected cells and stocks before any rule changes. IRQs are masked during the short copy; original flags/registers are restored.

Resident header, all offsets hexadecimal unless stated: magic TRDFLAY1 at0, ABI version byte8; op9 (1 snapshot,2 apply), status10 decimal (1 success,2 stale,3 phase,4 invalid), active11 decimal, seq12 decimal, ack14 decimal, player16 decimal, gameDS20 decimal. Expected stocks32 decimal; next stocks38; snapshot stocks44. Far pointers52/56/60 decimal. Expected cells64, next208, snapshot352, draw commands496; all these offsets decimal. Each quarter144bytes; each command28bytes, max144. Reset entry0x1200, exit0x1600, original PSP backup0x1f00; block0x2000bytes. Change the ABI magic/version when changing a layout that saved emulator states may contain.

Build with portable NASM in ../runtime/traders-defense-20261104/tools/nasm-2.16.03/:

    nasm -f bin defense-bootstrap.asm -o defense-bootstrap.bin
    nasm -f bin defense-native.asm -o defense-native.bin

Expected binary sizes128 and8192bytes. Source/binary pairs are delivered together. Node checks: node --test defense-layout.test.mjs protocol.test.mjs ../tests/test_traders_input.mjs. Native helper harness: ../runtime/traders-defense-20261104/verify-helper.py. Actual DOS harness: verify-emulator.mjs in that directory. UI/service QA is isolated and must preserve personal templates and existing rooms; no fake application accounts or database replacement.

Storage: one atomic JSON slot per signed account UID, seat-independent mirrored inward coordinates. Never accept UID/seat from browser action fields. Resolve identity from the signed connection and current InputLease. Bound layout coordinates, layers, laser count and total material; reject all on any blocked desired cell or insufficient material. The template is not part of the original game's native save format.

The shared launcher's existing source fingerprint includes worker.mjs/server.mjs, not every imported module. When delivering later helper changes, update the worker integration as well and use the universal launcher for a controlled reload. Never run a separate service or mutate an existing personal save for tests.

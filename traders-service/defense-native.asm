bits 16
org 0
; Header: magic, version, operation, status, active, sequence, ack, player.
 db 'TRDFLAY1'
 db 1,0,0,0
 dw 0,0
 db 0,0,0,0
 dw 0,0,0,0
 times 32-($-$$) db 0
 times 20 db 0
RESET_PTR: dw 0x20,0
EXIT_PTR: dw 0x667,0
STOCK_PTR: dw 0xa0c,0
 times 0x1200-($-$$) db 0
reset_handler:
 call far [cs:RESET_PTR]
 pushf
 pusha
 push ds
 push es
 cli
 cld
 mov byte [cs:11],1
 cmp byte [cs:9],0
 je .done
 mov ax,ds
 cmp ax,[cs:20]
 jne .invalid
 xor bx,bx
 mov bl,[cs:16]
 cmp bl,3
 ja .invalid
 cmp byte [bx+0x840],0
 jne .phase_error
 mov al,[bx+0x43e0]
 cmp al,13
 je .phase_ok
 cmp al,14
 jne .phase_error
.phase_ok:
 mov al,[bx+0x854]
 mov [cs:17],al
 mov al,[bx+0x85c]
 mov [cs:18],al
 push cs
 pop es
 cmp byte [cs:9],1
 je .snapshot
 cmp byte [cs:9],2
 jne .invalid
 cmp word [cs:24],144
 ja .invalid
 ; Expected stocks must still match the validated snapshot.
 shl bx,1
 mov ax,[bx+0x3044]
 cmp ax,[cs:32]
 jne .stale
 mov ax,[bx+0x411a]
 cmp ax,[cs:34]
 jne .stale
 mov ax,[bx+0x340a]
 cmp ax,[cs:36]
 jne .stale
 call region_start
 mov di,64
 mov dx,12
.compare_column:
 mov cx,12
 repe cmpsb
 jne .stale
 add si,14
 dec dx
 jnz .compare_column
 ; Apply only this player's 12x12 region, after the complete comparison.
 call region_start
 mov di,si
 mov si,208
 push ds
 push es
 pop ds
 pop es
 mov dx,12
.copy_column:
 mov cx,12
 rep movsb
 add di,14
 dec dx
 jnz .copy_column
 push es
 pop ds
 push cs
 pop es
 xor bx,bx
 mov bl,[cs:16]
 shl bx,1
 mov ax,[cs:38]
 mov [bx+0x3044],ax
 mov ax,[cs:40]
 mov [bx+0x411a],ax
 mov ax,[cs:42]
 mov [bx+0x340a],ax
 ; Populate the game's own graphics command queue after its normal reset.
 mov ax,[cs:24]
 mov [0x15ec],ax
 mov dx,28
 mul dx
 mov cx,ax
 add ax,0x15ee
 mov [0x15e8],ax
 mov ax,ds
 mov [0x15ea],ax
 push ds
 push cs
 pop ds
 pop es
 mov si,496
 mov di,0x15ee
 rep movsb
 push es
 pop ds
 push cs
 pop es
 ; Original inventory renderer appends the three visible stock counters.
 xor ax,ax
 mov al,[0x37d8]
 push ax
 mov al,[cs:16]
 mov [0x37d8],al
 xor bx,bx
 mov bl,al
 xor ax,ax
 mov al,[bx+0x2ebe]
 push ax
 call far [cs:STOCK_PTR]
 add sp,2
 pop ax
 mov [0x37d8],al
 jmp .success
.snapshot:
 shl bx,1
 mov ax,[bx+0x3044]
 mov [cs:44],ax
 mov ax,[bx+0x411a]
 mov [cs:46],ax
 mov ax,[bx+0x340a]
 mov [cs:48],ax
 call region_start
 mov di,352
 mov dx,12
.snapshot_column:
 mov cx,12
 rep movsb
 add si,14
 dec dx
 jnz .snapshot_column
.success:
 mov byte [cs:10],1
 jmp .ack
.stale:
 mov byte [cs:10],2
 jmp .ack
.phase_error:
 mov byte [cs:10],3
 jmp .ack
.invalid:
 mov byte [cs:10],4
.ack:
 mov ax,[cs:12]
 mov [cs:14],ax
 mov byte [cs:9],0
.done:
 pop es
 pop ds
 popa
 popf
 retf
region_start:
 xor ax,ax
 mov al,[cs:17]
 mov si,26
 mul si
 mov si,ax
 xor ax,ax
 mov al,[cs:18]
 add si,ax
 add si,0x4922
 ret
 times 0x1600-($-$$) db 0
exit_handler:
 pushf
 push ax
 cli
 cld
 mov byte [cs:11],0
 cmp byte [cs:9],0
 je .done
 mov byte [cs:10],3
 mov ax,[cs:12]
 mov [cs:14],ax
 mov byte [cs:9],0
.done:
 pop ax
 popf
 jmp far [cs:EXIT_PTR]
 times 0x2000-($-$$) db 0

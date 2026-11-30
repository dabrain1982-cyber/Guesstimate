bits 16
org 0x1800
 db 'TRDWAIT1'
 db 0,0
 dw 0,0
 dw 0
 dw 0x0521,0
 times 0x20-($-$$) db 0
observe:
 pushf
 push ax
 cmp byte [cs:0x1808],0
 jne .active
 inc word [cs:0x180a]
.active:
 mov al,[ss:bp-1]
 mov [cs:0x1809],al
 mov [cs:0x180c],di
 mov byte [cs:0x1808],1
 pop ax
 popf
 jmp far [cs:0x1810]
 times 0x80-($-$$) db 0
finish:
 mov byte [cs:0x1808],0
 mov byte [cs:0x1809],0
 ; Original22f3:0179..017e epilogue, unchanged.
 pop di
 pop si
 mov sp,bp
 pop bp
 retf
 times 0xc0-($-$$) db 0
 times 64 db 0

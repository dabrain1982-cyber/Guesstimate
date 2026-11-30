bits 16
org 0x1900
 db 'TRDWAIT2'
 db 0,0
 dw 0,0,0,0,0,0,0
 times 0x18-($-$$) db 0
INPUT_PTR: dw 0x002a,0
FRAME_PTR: dw 0x0521,0
CONTRIB_PTR: dw 0x04ca,0
 times 0x30-($-$$) db 0
 times 32 db 0
 times 0x80-($-$$) db 0
observe_input:
 pushf
 pusha
 push ds
 push es
 ; BP belongs to0f83:0003. Unwrap036f if present.
 mov bx,bp
 mov ax,[ss:bx+2]
 mov dx,[ss:bx+4]
 cmp dx,[cs:INPUT_PTR+2]
 jne .direct
 cmp ax,0x0379
 jne .direct
 mov bx,[ss:bx]
 mov ax,[ss:bx+2]
 mov dx,[ss:bx+4]
.direct:
 mov bx,[ss:bx]
 cmp byte [cs:0x1908],1
 jne .new_phase
 cmp ax,[cs:0x190c]
 jne .new_phase
 cmp dx,[cs:0x190e]
 je .store
.new_phase:
 inc word [cs:0x190a]
.store:
 mov byte [cs:0x1908],0
 mov [cs:0x190c],ax
 mov [cs:0x190e],dx
 mov ax,ss
 mov [cs:0x1910],ax
 mov [cs:0x1912],bx
 inc word [cs:0x1914]
 mov si,bx
 sub si,32
 mov ds,ax
 push cs
 pop es
 mov di,0x1930
 mov cx,32
 cld
 rep movsb
 mov byte [cs:0x1908],1
 pop es
 pop ds
 popa
 popf
 jmp far [cs:INPUT_PTR]
 times 0x180-($-$$) db 0
finish_frame:
 mov byte [cs:0x1908],0
 ; Original0667 prologue and its near-call to0521, relocated as far-call.
 push bp
 mov bp,sp
 call far [cs:FRAME_PTR]
 jmp far [cs:0x1ac0]
 times 0x1b0-($-$$) db 0
contribution_wrapper:
 call far [cs:CONTRIB_PTR]
 mov byte [cs:0x1908],0
 retf
 times 0x1c0-($-$$) db 0
 dw 0x066e,0
 times 0x400-($-$$) db 0

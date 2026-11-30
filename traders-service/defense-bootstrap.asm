bits 16
org 0x80
; The PSP command tail is unused after Traders startup. Original bytes are backed up.
reset_boot:
 call far [cs:0xee]
 pushf
 pusha
 push ds
 push es
 mov byte [cs:0xec],1
 cmp word [cs:0xe8],0
 jne .done
 cmp byte [cs:0xea],2
 je .done
 push byte 0
 push word 0x2010
 call far [cs:0xf6]
 add sp,4
 test ax,ax
 jz .no_memory
 add ax,15
 shr ax,4
 add ax,dx
 mov [cs:0xe8],ax
 mov byte [cs:0xea],1
 jmp .done
.no_memory:
 mov byte [cs:0xea],2
.done:
 pop es
 pop ds
 popa
 popf
 retf
 times 0x50-($-$$) db 0x90
exit_boot:
 mov byte [cs:0xec],0
 jmp far [cs:0xf2]
 times 0x60-($-$$) db 0x90
 db 'TRDFB001'
 dw 0
 db 0,0,0,0
 dw 0x20,0
 dw 0x667,0
 dw 0x2cc,0
 times 128-($-$$) db 0

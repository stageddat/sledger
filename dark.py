from PIL import Image

# Abrir imagen
bg_img = Image.open('mañana.png')

# Crear nueva imagen con canal alpha
bg_with_alpha = Image.new('RGBA', bg_img.size)

# Pegar imagen original
bg_with_alpha.paste(bg_img)

# Aplicar canal alpha
alpha = Image.new('L', bg_img.size, color=128) 
bg_with_alpha.putalpha(alpha)

# Guardar imagen editada
bg_with_alpha.save('mañana.png')

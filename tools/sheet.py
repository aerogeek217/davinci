import cv2,numpy as np,sys
names=sys.argv[2:]; cols=int(sys.argv[1]); ims=[cv2.imread(f'prev/{n}.jpg') for n in names]
while len(ims)%cols: ims.append(np.zeros_like(ims[0]))
cv2.imwrite('prev/sheet.jpg',np.vstack([np.hstack(ims[i:i+cols]) for i in range(0,len(ims),cols)]))

import COS from 'cos-js-sdk-v5'

const cos = new COS({
  SecretId: import.meta.env.VITE_COS_SECRET_ID,
  SecretKey: import.meta.env.VITE_COS_SECRET_KEY,
})


const getFileExtension = (fileName) => {
  if (!fileName || typeof fileName !== 'string') {
    return 'jpg'
  }
  const ext = fileName.split('.').pop()
  return ext.toLowerCase() || 'jpg'
}

const uploadFileToCOS = async (file, bucket, region, options = {}) => {
  return new Promise((resolve, reject) => {
    const fileNameAttr = file.name || file.originalName || 'image'
    const fileExtension = getFileExtension(fileNameAttr)
    const now = new Date()
    
    const folder = options.folder || 'register'
    const projectCode = options.projectCode || 'default'
    
    let fileName = ''
    
    if (options.useDateFolder) {
      const year = now.getFullYear()
      const month = String(now.getMonth() + 1).padStart(2, '0')
      const day = String(now.getDate()).padStart(2, '0')
      const originalName = fileNameAttr.replace(/\.[^/.]+$/, '')
      const timestamp = now.getTime()
      fileName = `${folder}/${year}/${month}/${day}/${projectCode}_${originalName}_${timestamp}.${fileExtension}`
    } else {
      fileName = `${folder}/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExtension}`
    }
    
    cos.putObject({
      Bucket: bucket || 'photo-1331824112',
      Region: region || 'ap-guangzhou',
      Key: fileName,
      Body: file,
      onProgress: (progressData) => {
        console.log('上传进度:', progressData.percent)
      }
    }, (err, data) => {
      if (err) {
        reject(err)
      } else {
        const url = `https://${bucket || 'photo-1331824112'}.cos.${region || 'ap-guangzhou'}.myqcloud.com/${fileName}`
        resolve(url)
      }
    })
  })
}

export { cos, uploadFileToCOS }
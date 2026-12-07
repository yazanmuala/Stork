-- Raise product image limit to 5 MB (run if you already created the bucket)
update storage.buckets
set file_size_limit = 5242880
where id = 'product-images';

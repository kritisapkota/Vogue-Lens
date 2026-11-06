USE vogue_lens;

INSERT IGNORE INTO categories(name) VALUES
('Tops'), ('Bottoms'), ('Dresses'), ('Outerwear'), ('Footwear'), ('Accessories');

INSERT IGNORE INTO styles(name) VALUES
('Casual'), ('Formal'), ('Streetwear'), ('Vintage'), ('Minimal'), ('Preppy'), ('Bohemian');

INSERT IGNORE INTO colors(name, hex_code) VALUES
('Black','#111111'), ('White','#F5F5F5'), ('Blue','#315B8A'), ('Beige','#D9C6A5'),
('Red','#9F2F35'), ('Green','#4B6B50'), ('Brown','#7B5742'), ('Grey','#777777'), ('Pink','#D79AA8');

INSERT INTO looks(title,description,image_url,category_id,style_id,occasion,season,tags,featured,trending,editors_pick,trend_score)
SELECT 'City Layers','Oversized blazer, clean tee and relaxed denim for an effortless city look.',
'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=900&q=80',c.id,s.id,'College','Autumn','layering,blazer,denim',1,1,1,96
FROM categories c, styles s WHERE c.name='Outerwear' AND s.name='Streetwear'
UNION ALL
SELECT 'Soft Minimal','Neutral tailoring with tonal layers and understated accessories.',
'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=80',c.id,s.id,'Work','Spring','neutral,tailoring,clean',1,1,1,94
FROM categories c, styles s WHERE c.name='Outerwear' AND s.name='Minimal'
UNION ALL
SELECT 'Weekend Denim','Relaxed denim styling for coffee runs and casual weekends.',
'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=900&q=80',c.id,s.id,'Casual','Summer','denim,weekend,relaxed',1,1,0,91
FROM categories c, styles s WHERE c.name='Bottoms' AND s.name='Casual'
UNION ALL
SELECT 'Modern Formal','Sharp monochrome styling for dinners, presentations and evening events.',
'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80',c.id,s.id,'Formal','Winter','monochrome,elegant,evening',1,1,1,93
FROM categories c, styles s WHERE c.name='Dresses' AND s.name='Formal'
UNION ALL
SELECT 'Campus Preppy','A polished knit-and-shirt combination designed for everyday campus style.',
'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80',c.id,s.id,'College','Autumn','campus,knit,preppy',0,1,1,88
FROM categories c, styles s WHERE c.name='Tops' AND s.name='Preppy'
UNION ALL
SELECT 'Vintage Market','Warm earthy separates inspired by flea-market finds and retro silhouettes.',
'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80',c.id,s.id,'Casual','Autumn','retro,earthy,vintage',1,0,1,86
FROM categories c, styles s WHERE c.name='Tops' AND s.name='Vintage'
UNION ALL
SELECT 'Summer Linen','Airy linen layers in soft neutrals for warm-weather travel.',
'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&w=900&q=80',c.id,s.id,'Vacation','Summer','linen,travel,light',1,1,0,92
FROM categories c, styles s WHERE c.name='Tops' AND s.name='Minimal'
UNION ALL
SELECT 'Date Night Red','A bold red evening look balanced with simple accessories.',
'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=900&q=80',c.id,s.id,'Date Night','Winter','red,evening,bold',0,1,1,90
FROM categories c, styles s WHERE c.name='Dresses' AND s.name='Formal'
UNION ALL
SELECT 'Boho Escape','Flowing textures and natural tones for festivals and beach escapes.',
'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?auto=format&fit=crop&w=900&q=80',c.id,s.id,'Vacation','Summer','boho,festival,texture',0,0,1,82
FROM categories c, styles s WHERE c.name='Dresses' AND s.name='Bohemian'
UNION ALL
SELECT 'Monochrome Street','Black and grey streetwear with strong proportions and clean sneakers.',
'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=900&q=80',c.id,s.id,'Casual','Winter','black,street,sneakers',1,1,0,95
FROM categories c, styles s WHERE c.name='Footwear' AND s.name='Streetwear'
UNION ALL
SELECT 'Clean White Shirt','A timeless white-shirt formula that works from college to dinner.',
'https://images.unsplash.com/photo-1605763240000-7e93b172d754?auto=format&fit=crop&w=900&q=80',c.id,s.id,'Work','All Season','shirt,timeless,clean',0,0,1,84
FROM categories c, styles s WHERE c.name='Tops' AND s.name='Minimal'
UNION ALL
SELECT 'Retro Denim Jacket','Classic denim outerwear with a vintage-inspired palette.',
'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=80',c.id,s.id,'College','Spring','denim,jacket,retro',0,1,0,87
FROM categories c, styles s WHERE c.name='Outerwear' AND s.name='Vintage';

INSERT IGNORE INTO look_colors(look_id,color_id)
SELECT l.id,c.id FROM looks l JOIN colors c ON
    (l.title IN ('City Layers','Monochrome Street') AND c.name IN ('Black','Grey')) OR
    (l.title IN ('Soft Minimal','Summer Linen') AND c.name IN ('Beige','White')) OR
    (l.title='Weekend Denim' AND c.name IN ('Blue','White')) OR
    (l.title='Modern Formal' AND c.name IN ('Black','White')) OR
    (l.title='Campus Preppy' AND c.name IN ('Blue','Beige')) OR
    (l.title='Vintage Market' AND c.name IN ('Brown','Green')) OR
    (l.title='Date Night Red' AND c.name IN ('Red','Black')) OR
    (l.title='Boho Escape' AND c.name IN ('Beige','Brown')) OR
    (l.title='Clean White Shirt' AND c.name IN ('White','Black')) OR
    (l.title='Retro Denim Jacket' AND c.name IN ('Blue','Brown'));

-- Anonymous demo engagement makes analytics useful before anyone registers.
INSERT INTO user_interactions(user_id,look_id,interaction_type,occurred_at)
SELECT NULL,l.id,'VIEW',CURRENT_TIMESTAMP FROM looks l;
INSERT INTO user_interactions(user_id,look_id,interaction_type,occurred_at)
SELECT NULL,l.id,'SAVE',CURRENT_TIMESTAMP FROM looks l WHERE l.trending=1;
INSERT INTO user_interactions(user_id,look_id,interaction_type,occurred_at)
SELECT NULL,l.id,'SAVE',CURRENT_TIMESTAMP FROM looks l WHERE l.trend_score >= 92;

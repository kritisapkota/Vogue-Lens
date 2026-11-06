package com.voguelens.studio;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;

@RestController
@RequestMapping("/api")
public class StudioController {
    private final JdbcTemplate jdbc;
    private final AiStylistService aiStylist;
    public StudioController(JdbcTemplate jdbc, AiStylistService aiStylist) { this.jdbc = jdbc; this.aiStylist=aiStylist; }

    private long user(Authentication auth) {
        List<Long> ids = jdbc.query("SELECT id FROM users WHERE email=?", (rs, n) -> rs.getLong(1), auth.getName());
        if (ids.isEmpty()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        return ids.get(0);
    }
    private String required(Map<String,Object> b, String key, int max) {
        Object v=b.get(key); String s=v==null?"":v.toString().trim();
        if(s.isEmpty()||s.length()>max) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,key+" is required (max "+max+")"); return s;
    }
    private String optional(Map<String,Object> b,String key,int max) {
        Object v=b.get(key); if(v==null)return null; String s=v.toString().trim();
        if(s.length()>max) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,key+" is too long"); return s.isEmpty()?null:s;
    }
    private boolean owned(String table,long id,long uid) {
        Integer n=jdbc.queryForObject("SELECT COUNT(*) FROM "+table+" WHERE id=? AND user_id=?",Integer.class,id,uid); return n!=null&&n>0;
    }

    @GetMapping("/wardrobe")
    public List<Map<String,Object>> wardrobe(Authentication a) { return jdbc.queryForList("SELECT id,name,category,color,season,image_url AS imageUrl,notes,created_at AS createdAt FROM wardrobe_items WHERE user_id=? ORDER BY created_at DESC",user(a)); }
    @PostMapping("/wardrobe")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> addWardrobe(@RequestBody Map<String,Object> b, Authentication a) {
        long uid=user(a); jdbc.update("INSERT INTO wardrobe_items(user_id,name,category,color,season,image_url,notes) VALUES(?,?,?,?,?,?,?)",uid,required(b,"name",160),required(b,"category",80),optional(b,"color",80),optional(b,"season",40),https(optional(b,"imageUrl",2048)),optional(b,"notes",500));
        return Map.of("id",jdbc.queryForObject("SELECT LAST_INSERT_ID()",Long.class),"status","created");
    }
    @DeleteMapping("/wardrobe/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteWardrobe(@PathVariable long id,Authentication a){jdbc.update("DELETE FROM wardrobe_items WHERE id=? AND user_id=?",id,user(a));}

    @GetMapping("/outfits")
    public List<Map<String,Object>> outfits(Authentication a){return jdbc.queryForList("SELECT id,name,occasion,notes,created_at AS createdAt FROM outfits WHERE user_id=? ORDER BY created_at DESC",user(a));}
    @PostMapping("/outfits") @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> addOutfit(@RequestBody Map<String,Object>b,Authentication a){
        long uid=user(a); jdbc.update("INSERT INTO outfits(user_id,name,occasion,notes) VALUES(?,?,?,?)",uid,required(b,"name",160),optional(b,"occasion",80),optional(b,"notes",500));
        long id=jdbc.queryForObject("SELECT LAST_INSERT_ID()",Long.class);
        Object raw=b.get("itemIds"); if(raw instanceof List<?> items) for(Object item:items){long itemId;try{itemId=Long.parseLong(item.toString());}catch(Exception e){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"itemIds must be numeric");} if(!owned("wardrobe_items",itemId,uid)){jdbc.update("DELETE FROM outfits WHERE id=?",id);throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Outfit items must belong to your wardrobe");} jdbc.update("INSERT IGNORE INTO outfit_items(outfit_id,wardrobe_item_id) VALUES(?,?)",id,itemId);}
        return Map.of("id",id,"status","created");
    }
    @DeleteMapping("/outfits/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteOutfit(@PathVariable long id,Authentication a){jdbc.update("DELETE FROM outfits WHERE id=? AND user_id=?",id,user(a));}
    @GetMapping("/outfits/{id}/items")
    public List<Map<String,Object>> outfitItems(@PathVariable long id,Authentication a){if(!owned("outfits",id,user(a)))throw new ResponseStatusException(HttpStatus.NOT_FOUND);return jdbc.queryForList("SELECT w.id,w.name,w.category,w.color,w.season,w.image_url AS imageUrl FROM outfit_items oi JOIN wardrobe_items w ON w.id=oi.wardrobe_item_id WHERE oi.outfit_id=? ORDER BY w.category,w.name",id);}

    @GetMapping("/moodboards")
    public List<Map<String,Object>> boards(Authentication a){return jdbc.queryForList("SELECT id,name,description,created_at AS createdAt FROM moodboards WHERE user_id=? ORDER BY created_at DESC",user(a));}
    @PostMapping("/moodboards") @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> addBoard(@RequestBody Map<String,Object>b,Authentication a){jdbc.update("INSERT INTO moodboards(user_id,name,description) VALUES(?,?,?)",user(a),required(b,"name",160),optional(b,"description",500));return Map.of("id",jdbc.queryForObject("SELECT LAST_INSERT_ID()",Long.class),"status","created");}
    @DeleteMapping("/moodboards/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteBoard(@PathVariable long id,Authentication a){jdbc.update("DELETE FROM moodboards WHERE id=? AND user_id=?",id,user(a));}
    @GetMapping("/moodboards/{id}/assets")
    public List<Map<String,Object>> boardAssets(@PathVariable long id,Authentication a){if(!owned("moodboards",id,user(a)))throw new ResponseStatusException(HttpStatus.NOT_FOUND);return jdbc.queryForList("SELECT id,title,image_url AS imageUrl,source_url AS sourceUrl,creator_name AS creator,license_name AS license,license_url AS licenseUrl FROM moodboard_assets WHERE moodboard_id=? ORDER BY created_at DESC",id);}
    @PostMapping("/moodboards/{id}/assets") @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> addAsset(@PathVariable long id,@RequestBody Map<String,Object>b,Authentication a){if(!owned("moodboards",id,user(a)))throw new ResponseStatusException(HttpStatus.NOT_FOUND);String image=https(required(b,"imageUrl",2048));jdbc.update("INSERT INTO moodboard_assets(moodboard_id,title,image_url,source_url,creator_name,license_name,license_url) VALUES(?,?,?,?,?,?,?)",id,required(b,"title",500),image,https(optional(b,"sourceUrl",2048)),optional(b,"creator",255),optional(b,"license",255),https(optional(b,"licenseUrl",2048)));return Map.of("status","saved");}
    @DeleteMapping("/moodboards/{boardId}/assets/{assetId}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAsset(@PathVariable long boardId,@PathVariable long assetId,Authentication a){if(!owned("moodboards",boardId,user(a)))throw new ResponseStatusException(HttpStatus.NOT_FOUND);jdbc.update("DELETE FROM moodboard_assets WHERE id=? AND moodboard_id=?",assetId,boardId);}

    @GetMapping("/recommendations")
    public List<Map<String,Object>> recommendations(Authentication a){long uid=user(a);return jdbc.queryForList("SELECT l.id,l.title,l.image_url AS imageUrl,l.description,c.name AS category,s.name AS style,l.occasion,l.season,l.trend_score AS trendScore FROM looks l JOIN categories c ON c.id=l.category_id JOIN styles s ON s.id=l.style_id LEFT JOIN user_preferences p ON p.user_id=? AND p.preference_type='style' AND LOWER(p.preference_value)=LOWER(s.name) ORDER BY (p.id IS NOT NULL) DESC,l.trend_score DESC LIMIT 24",uid);}

    @PostMapping("/inspiration/{lookId}/recreate")
    public Map<String,Object> recreateFromLook(@PathVariable long lookId,Authentication a){
        long uid=user(a);
        List<Map<String,Object>> match=jdbc.queryForList("SELECT w.id,w.name FROM wardrobe_items w JOIN looks l ON l.id=? JOIN categories c ON c.id=l.category_id WHERE w.user_id=? AND (LOWER(w.category)=LOWER(c.name) OR LOWER(w.category)='accessories') AND (w.season IS NULL OR w.season='' OR LOWER(w.season)=LOWER(l.season)) ORDER BY (LOWER(w.category)=LOWER(c.name)) DESC,w.created_at DESC LIMIT 8",lookId,uid);
        if(match.isEmpty())return Map.of("status","no_match","message","Add matching wardrobe pieces for this category or season, then try again.");
        Map<String,Object> look=jdbc.queryForMap("SELECT title,occasion FROM looks WHERE id=?",lookId);
        jdbc.update("INSERT INTO outfits(user_id,name,occasion,notes) VALUES(?,?,?,?)",uid,"Inspired by: "+look.get("title"),look.get("occasion"),"Created from a look in the inspiration catalogue");
        long outfitId=jdbc.queryForObject("SELECT LAST_INSERT_ID()",Long.class);
        for(Map<String,Object> item:match)jdbc.update("INSERT IGNORE INTO outfit_items(outfit_id,wardrobe_item_id) VALUES(?,?)",outfitId,item.get("id"));
        return Map.of("status","created","outfitId",outfitId,"matchedItems",match.size());
    }

    @PostMapping("/stylist/advice")
    public Map<String,String> advice(@RequestBody Map<String,Object>b,Authentication a){user(a);String occasion=Optional.ofNullable(optional(b,"occasion",80)).orElse("everyday"),season=Optional.ofNullable(optional(b,"season",40)).orElse("current season"),color=Optional.ofNullable(optional(b,"color",80)).orElse("a neutral base");if(aiStylist.enabled())return Map.of("advice",aiStylist.advise(a.getName(),occasion,season,color),"type","ai");return Map.of("advice","For "+occasion+" in "+season+", start with "+color+" and balance one statement piece with simple layers. Choose comfortable shoes suited to the setting, then finish with one accessory that repeats a color in the outfit.","type","rule-based");}

    @PostMapping("/stylist/analyze-image")
    public Map<String,String> analyzeImage(@RequestBody Map<String,Object>b,Authentication a){user(a);return Map.of("analysis",aiStylist.analyze(a.getName(),required(b,"imageUrl",2048)),"type","ai-vision");}

    private String https(String value){if(value==null)return null;if(!value.startsWith("https://")||value.length()>2048)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Image and reference links must use HTTPS");return value;}
}

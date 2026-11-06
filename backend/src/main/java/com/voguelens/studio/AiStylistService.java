package com.voguelens.studio;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class AiStylistService {
    private final RestClient client;
    private final String apiKey;
    private final String model;
    private final ConcurrentHashMap<String,AtomicLong> lastCallByUser = new ConcurrentHashMap<>();

    public AiStylistService(RestClient.Builder builder,
            @Value("${app.openai.base-url:https://api.openai.com/v1}") String baseUrl,
            @Value("${app.openai.api-key:}") String apiKey,
            @Value("${app.openai.model:gpt-4.1-mini}") String model) {
        SimpleClientHttpRequestFactory factory=new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(5000); factory.setReadTimeout(30000);
        this.client = builder.baseUrl(baseUrl).requestFactory(factory).build();
        this.apiKey=apiKey; this.model=model;
    }

    AiStylistService(RestClient client,String apiKey,String model){this.client=client;this.apiKey=apiKey;this.model=model;}

    public boolean enabled(){return !apiKey.isBlank();}

    public String advise(String user,String occasion,String season,String color){
        return request(user,"Give practical, inclusive fashion styling guidance in 3 concise sentences. Do not make claims about body shape, identity, age, or health. Occasion: "+occasion+". Season: "+season+". Preferred color: "+color+".");
    }

    public String analyze(String user,String imageUrl){
        if(!imageUrl.startsWith("https://")||imageUrl.length()>2048)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Image must be an HTTPS URL");
        Map<String,Object> image=Map.of("type","input_image","image_url",imageUrl,"detail","low");
        Map<String,Object> text=Map.of("type","input_text","text","Describe only the visible clothing and accessories. Identify likely garment categories, visible colors, patterns, and a few styling ideas. Avoid identifying people or inferring sensitive traits. Keep the response concise.");
        Map<String,Object> input=Map.of("role","user","content",List.of(text,image));
        return send(user,List.of(input));
    }

    private String request(String user,String prompt){return send(user,List.of(Map.of("role","user","content",List.of(Map.of("type","input_text","text",prompt)))));}
    private String send(String user,List<Map<String,Object>> input){
        if(!enabled())throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"AI stylist is not configured. Set OPENAI_API_KEY on the backend.");
        long now=System.currentTimeMillis(); AtomicLong clock=lastCallByUser.computeIfAbsent(user,k->new AtomicLong()); long previous=clock.get();
        if(now-previous<5000||!clock.compareAndSet(previous,now))throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"Please wait before requesting another AI response");
        try {
            JsonNode response=client.post().uri("/responses").headers(h->h.setBearerAuth(apiKey))
                    .body(Map.of("model",model,"input",input,"max_output_tokens",220)).retrieve().body(JsonNode.class);
            StringBuilder out=new StringBuilder();
            if(response!=null&&response.path("output").isArray()) for(JsonNode item:response.path("output"))
                if("message".equals(item.path("type").asText())&&item.path("content").isArray()) for(JsonNode c:item.path("content"))
                    if("output_text".equals(c.path("type").asText())) out.append(c.path("text").asText());
            if(out.isEmpty())throw new IllegalStateException("AI provider returned no text");
            return out.toString().trim();
        } catch(ResponseStatusException ex){throw ex;}
        catch(Exception ex){throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"AI service is temporarily unavailable");}
    }
}
